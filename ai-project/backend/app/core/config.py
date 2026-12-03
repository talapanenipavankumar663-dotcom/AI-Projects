
from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from urllib.parse import urlparse


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "NEXUS AI API"
    frontend_origin: str = "http://localhost:5173"

    database_url: str

    jwt_secret_key: str = Field(
        validation_alias=AliasChoices("JWT_SECRET_KEY", "JWT_SECRET"),
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    google_api_key: str = ""
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    @model_validator(mode="after")
    def normalize_supabase_settings(self):
        url = (self.supabase_url or "").strip()
        key = (self.supabase_service_role_key or "").strip()

        if not url.lower().startswith(("http://", "https://")) and key.lower().startswith(("http://", "https://")):
            url, key = key, url

        parsed_url = urlparse(url)
        if parsed_url.scheme in {"http", "https"} and parsed_url.netloc:
            url = f"{parsed_url.scheme}://{parsed_url.netloc}"

        self.supabase_url = url.rstrip("/")
        self.supabase_service_role_key = key
        return self


settings = Settings()
