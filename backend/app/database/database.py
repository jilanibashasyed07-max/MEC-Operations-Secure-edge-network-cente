from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    if url.startswith("mysql://"):
        url = url.replace("mysql://", "mysql+pymysql://", 1)
    if url.startswith("mysql+pymysql://"):
        parsed_url = make_url(url)
        ssl_mode = parsed_url.query.get("ssl-mode", "").upper()
        if ssl_mode:
            if ssl_mode not in {"REQUIRED", "DISABLED"}:
                raise ValueError("MySQL ssl-mode must be REQUIRED or DISABLED")
            query = {key: value for key, value in parsed_url.query.items() if key != "ssl-mode"}
            url = parsed_url.set(query=query).render_as_string(hide_password=False)
    return url


database_url = normalize_database_url(settings.database_url)
connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
if database_url.startswith("mysql+pymysql://"):
    ssl_mode = make_url(settings.database_url).query.get("ssl-mode", "").upper()
    if ssl_mode == "REQUIRED":
        connect_args["ssl"] = {}
engine = create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

