from app.database.database import Base, engine, SessionLocal
from app.core.security import hash_password, verify_password, create_access_token
from jose import jwt
from app.core.config import settings


def test_password_and_token():
    assert verify_password("Test@123!", hash_password("Test@123!"))
    token = create_access_token("123", "admin")
    assert jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])["role"] == "admin"
