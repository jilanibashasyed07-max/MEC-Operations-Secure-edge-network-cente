import os
from collections.abc import Mapping

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.models import User
from app.services.system_settings import get_admin_configuration


def ensure_admin_account(db: Session, email: str, password: str, name: str = "Administrator") -> bool:
    try:
        normalized_email = str(TypeAdapter(EmailStr).validate_python(email.strip())).lower()
    except ValidationError as exc:
        raise ValueError("Enter a valid admin email address.") from exc

    if db.query(User).filter(User.email == normalized_email).first():
        return False

    if not 2 <= len(name) <= 100:
        raise ValueError("Admin name must be between 2 and 100 characters.")

    minimum_length = get_admin_configuration(db)["password_min_length"]
    if len(password) < minimum_length:
        raise ValueError(f"Admin password must contain at least {minimum_length} characters.")
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Admin password must be no more than 72 UTF-8 bytes.")

    db.add(User(
        name=name,
        email=normalized_email,
        password_hash=hash_password(password),
        role="admin",
        is_active=True,
    ))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.query(User).filter(User.email == normalized_email).first():
            return False
        raise
    return True


def provision_admin_from_environment(
    db: Session,
    environ: Mapping[str, str] | None = None,
) -> bool:
    environment = os.environ if environ is None else environ
    email = environment.get("ADMIN_EMAIL", "").strip()
    password = environment.get("ADMIN_PASSWORD")

    if not email and not password:
        return False
    if not email or not password:
        raise ValueError("Both ADMIN_EMAIL and ADMIN_PASSWORD must be set to provision an admin.")

    return ensure_admin_account(db, email, password)
