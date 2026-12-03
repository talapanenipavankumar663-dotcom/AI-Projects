from fastapi import APIRouter
from app.core.database import test_database_connection
from app.core.config import settings
from urllib.parse import urlparse

router = APIRouter()


@router.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}


@router.get("/health/database", tags=["health"])
def database_health():
    return test_database_connection()


@router.get("/health/deployment")
def deployment_health():
    url = (settings.supabase_url or "").strip()
    parsed = urlparse(url)
    supabase_configured = (
        parsed.scheme in {"http", "https"}
        and bool(parsed.netloc)
        and bool(settings.supabase_service_role_key)
    )
    return {
        "database": test_database_connection()["status"] == "connected",
        "supabase": supabase_configured,
        "google_api": bool(settings.google_api_key),
        "jwt": bool(settings.jwt_secret_key),
    }