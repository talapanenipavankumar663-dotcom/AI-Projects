from sqlalchemy import create_engine,text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import settings


engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_database_connection():
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT version()"))
            return {
                "status": "connected",
                "database": result.scalar()
            }
    except Exception as error:
        return {
            "status": "disconnected",
            "error": str(error)
        }