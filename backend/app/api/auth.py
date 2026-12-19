from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from app.database.database import get_db
from app.models.models import User, AuditLog, UserPreference
from app.schemas.schemas import UserCreate, Login, Token, UserOut, ProfileUpdate, PasswordUpdate, RoleUpdate, AdminAccountCreate, AccountUpdate, UserPreferencesOut, UserPreferencesUpdate
from app.core.security import hash_password, verify_password, create_access_token
from app.core.config import settings
from app.services.system_settings import ConfigurationError, get_admin_configuration

router = APIRouter(prefix="/api/auth", tags=["auth"])
bearer = HTTPBearer()


def admin_configuration(db: Session) -> dict:
    try:
        return get_admin_configuration(db)
    except ConfigurationError as exc:
        raise HTTPException(500, str(exc)) from exc


@router.post("/register", response_model=UserOut, status_code=201)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    config = admin_configuration(db)
    if not config["registration_enabled"]:
        raise HTTPException(403, "Public registration is disabled")
    if len(payload.password) < config["password_min_length"]:
        raise HTTPException(422, f"Password must contain at least {config['password_min_length']} characters")
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(409, "Email already registered")
    user = User(name=payload.name, email=payload.email.lower(), password_hash=hash_password(payload.password), role="user")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(payload: Login, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash) or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    token = create_access_token(str(user.id), user.role, admin_configuration(db)["access_token_minutes"])
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/policy")
def policy(db: Session = Depends(get_db)):
    config = admin_configuration(db)
    return {
        "registration_enabled": config["registration_enabled"],
        "password_min_length": config["password_min_length"],
    }


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer), db: Session = Depends(get_db)):
    try:
        data = jwt.decode(credentials.credentials, settings.secret_key, algorithms=[settings.algorithm])
        user_id = int(data["sub"])
    except (JWTError, ValueError, KeyError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Inactive or unknown user")
    return user


def require_admin(user: User = Depends(get_current_user)):
    if user.role.lower() != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Administrator access required")
    return user


def require_user(user: User = Depends(get_current_user)):
    if user.role.lower() not in ("admin", "user"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Valid user role required")
    return user


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.get("/preferences", response_model=UserPreferencesOut)
def get_preferences(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    preferences = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not preferences:
        return {"user_id": user.id}
    return preferences


@router.put("/preferences", response_model=UserPreferencesOut)
def update_preferences(
    payload: UserPreferencesUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    preferences = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not preferences:
        preferences = UserPreference(user_id=user.id)
        db.add(preferences)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(preferences, key, value)
    db.add(AuditLog(user_id=user.id, action="preferences.updated", details="Updated personal preferences"))
    db.commit()
    db.refresh(preferences)
    return preferences


@router.put("/profile", response_model=UserOut)
def update_profile(payload: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.name = payload.name
    db.commit()
    db.refresh(user)
    return user


@router.put("/password")
def update_password(payload: PasswordUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect")
    minimum_length = admin_configuration(db)["password_min_length"]
    if len(payload.new_password) < minimum_length:
        raise HTTPException(422, f"Password must contain at least {minimum_length} characters")
    user.password_hash = hash_password(payload.new_password)
    db.add(AuditLog(user_id=user.id, action="password.changed", details="User changed their own password"))
    db.commit()
    return {"status": "Password updated"}


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(User).order_by(User.id).all()


@router.put("/users/{user_id}/role", response_model=UserOut)
def update_role(user_id: int, payload: RoleUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.id == admin.id:
        raise HTTPException(400, "Use a separate administrator account to change your own role")
    user.role = payload.role
    db.add(AuditLog(user_id=admin.id, action="user.role.changed",
                   details=f"Changed role for user {user_id} to {payload.role}"))
    db.commit()
    db.refresh(user)
    return user


@router.get("/users/{user_id}", response_model=UserOut)
def get_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    return user


@router.post("/users", response_model=UserOut, status_code=201)
def create_account(payload: AdminAccountCreate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    minimum_length = admin_configuration(db)["password_min_length"]
    if len(payload.password) < minimum_length:
        raise HTTPException(422, f"Password must contain at least {minimum_length} characters")
    email = payload.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "Email already registered")
    user = User(name=payload.name, email=email,
                password_hash=hash_password(payload.password), role=payload.role, is_active=True)
    db.add(user)
    db.add(AuditLog(user_id=admin.id, action="user.created",
                    details=f"Created {payload.role} account {email}"))
    db.commit()
    db.refresh(user)
    return user


@router.patch("/users/{user_id}", response_model=UserOut)
def update_account(user_id: int, payload: AccountUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.id == admin.id and (payload.role is not None or payload.is_active is False):
        raise HTTPException(400, "Administrators cannot demote or deactivate their own account")
    if payload.name is not None:
        user.name = payload.name
    if payload.role is not None:
        user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.add(AuditLog(user_id=admin.id, action="user.updated",
                    details=f"Updated account {user.email}: role={user.role}, active={user.is_active}"))
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_account(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.id == admin.id:
        raise HTTPException(400, "Administrators cannot delete their own account")
    db.delete(user)
    db.add(AuditLog(user_id=admin.id, action="user.deleted",
                    details=f"Deleted account {user.email}"))
    db.commit()
