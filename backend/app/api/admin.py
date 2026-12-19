from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import User, AuditLog, SystemSetting
from app.schemas.schemas import AdminConfiguration, SettingUpdate, UserOut, RoleUpdate
from app.api.auth import require_admin
from app.services.system_settings import (
    SETTING_KEYS,
    ConfigurationError,
    get_admin_configuration,
    save_admin_configuration,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/audit-logs")
def audit_logs(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(500).all()


@router.get("/settings")
def get_settings(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(SystemSetting).order_by(SystemSetting.key).all()


@router.get("/configuration", response_model=AdminConfiguration)
def get_configuration(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    try:
        return get_admin_configuration(db)
    except ConfigurationError as exc:
        raise HTTPException(500, str(exc)) from exc


@router.put("/configuration", response_model=AdminConfiguration)
def update_configuration(
    payload: AdminConfiguration,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    save_admin_configuration(db, payload.model_dump())
    db.add(AuditLog(
        user_id=admin.id,
        action="configuration.updated",
        details="Updated system, network and security configuration",
    ))
    db.commit()
    return get_admin_configuration(db)


@router.put("/settings")
def update_setting(payload: SettingUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    if payload.key in SETTING_KEYS.values():
        raise HTTPException(400, "Manage this setting through /api/admin/configuration")
    setting = db.query(SystemSetting).filter(SystemSetting.key == payload.key).first()
    if setting:
        setting.value = payload.value
    else:
        setting = SystemSetting(key=payload.key, value=payload.value)
        db.add(setting)
    db.add(AuditLog(user_id=admin.id, action="setting.updated",
                    details=f"Updated setting {payload.key}"))
    db.commit()
    db.refresh(setting)
    return setting


@router.get("/users", response_model=list[UserOut])
def users(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(User).order_by(User.id).all()


@router.put("/users/{user_id}/role", response_model=UserOut)
def role(user_id: int, payload: RoleUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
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
