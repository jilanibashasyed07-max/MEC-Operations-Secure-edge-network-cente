import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.security import verify_password
from app.database.database import Base
from app.models.models import User
from create_admin import create_admin_account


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
    user = create_admin_account(
        db_session,
        "Radha@Example.com",
        "A-Strong-Admin-Password",
        "Radha",
    )

    assert user.email == "radha@example.com"
    assert user.role == "admin"
    assert user.is_active is True
    assert verify_password("A-Strong-Admin-Password", user.password_hash)

    with pytest.raises(ValueError, match="already exists"):
        create_admin_account(db_session, user.email, "Different-Strong-Password")

    db_session.refresh(user)
    assert verify_password("A-Strong-Admin-Password", user.password_hash)
