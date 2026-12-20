import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.security import verify_password
from app.database.database import Base
from app.models.models import User
from app.services.admin_provisioning import ensure_admin_account, provision_admin_from_environment


@pytest.fixture
def db_session(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'admin-provisioning.db'}")
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def test_admin_provisioning_creates_admin_and_refuses_to_overwrite(db_session):
    created = ensure_admin_account(
        db_session,
        "Radha@Example.com",
        "A-Strong-Admin-Password",
        "Radha",
    )
    assert created is True

    user = db_session.query(User).filter(User.email == "radha@example.com").one()
    assert user.email == "radha@example.com"
    assert user.role == "admin"
    assert user.is_active is True
    assert verify_password("A-Strong-Admin-Password", user.password_hash)

    assert ensure_admin_account(db_session, user.email, "Different-Strong-Password") is False

    db_session.refresh(user)
    assert verify_password("A-Strong-Admin-Password", user.password_hash)


def test_env_provisioning_is_optional_and_idempotent(db_session):
    assert provision_admin_from_environment(db_session, {}) is False
    assert provision_admin_from_environment(db_session, {
        "ADMIN_EMAIL": "admin@example.com",
        "ADMIN_PASSWORD": "A-Strong-Admin-Password",
    }) is True
    assert provision_admin_from_environment(db_session, {
        "ADMIN_EMAIL": "admin@example.com",
        "ADMIN_PASSWORD": "A-Different-Admin-Password",
    }) is False

    user = db_session.query(User).filter(User.email == "admin@example.com").one()
    assert verify_password("A-Strong-Admin-Password", user.password_hash)


def test_env_provisioning_rejects_partial_configuration(db_session):
    with pytest.raises(ValueError, match="Both ADMIN_EMAIL and ADMIN_PASSWORD"):
        provision_admin_from_environment(db_session, {"ADMIN_EMAIL": "admin@example.com"})
