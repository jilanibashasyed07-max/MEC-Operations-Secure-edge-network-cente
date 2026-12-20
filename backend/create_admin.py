import os
from getpass import getpass

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.database import SessionLocal
from app.models.models import User
from app.services.system_settings import get_admin_configuration


def create_admin_account(db: Session, email: str, password: str, name: str = "Administrator") -> User:
    try:
        normalized_email = str(TypeAdapter(EmailStr).validate_python(email.strip())).lower()
    except ValidationError as exc:
        raise ValueError("Enter a valid admin email address.") from exc

    if not 2 <= len(name) <= 100:
        raise ValueError("Admin name must be between 2 and 100 characters.")

    minimum_length = get_admin_configuration(db)["password_min_length"]
    if len(password) < minimum_length:
        raise ValueError(f"Admin password must contain at least {minimum_length} characters.")
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Admin password must be no more than 72 UTF-8 bytes.")

    if db.query(User).filter(User.email == normalized_email).first():
        raise ValueError(f"An account for {normalized_email} already exists; no account was changed.")

    user = User(
        name=name,
        email=normalized_email,
        password_hash=hash_password(password),
        role="admin",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main() -> None:
    email = os.getenv("ADMIN_EMAIL", "").strip()
    if not email:
        raise SystemExit("Set ADMIN_EMAIL to the new administrator's email before running this script.")

    password = getpass("New admin password: ")
    confirmation = getpass("Confirm admin password: ")
    if password != confirmation:
        raise SystemExit("Passwords do not match; no account was created.")

    db = SessionLocal()
    try:
        user = create_admin_account(db, email, password, os.getenv("ADMIN_NAME", "Administrator"))
    except ValueError as exc:
        db.rollback()
        raise SystemExit(str(exc)) from exc
    finally:
        db.close()

    print(f"Admin account created for {user.email}.")


if __name__ == "__main__":
    main()
