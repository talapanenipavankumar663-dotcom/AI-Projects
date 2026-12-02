from fastapi import APIRouter
from app.core.database import test_database_connection

router = APIRouter()


@router.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}


@router.get("/health/database", tags=["health"])
def database_health():
    return test_database_connection()