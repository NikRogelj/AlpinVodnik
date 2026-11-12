from pydantic_settings import BaseSettings, SettingsConfigDict
import os


class Settings(BaseSettings):
    DATABASE_URL: str          # obvezno, brez privzete vrednosti
    ENV: str = "dev"           # "dev" ali "prod"
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    MEDIA_BASE_URL: str = "http://localhost:8000/static"  # osnova za URL-je do slik v static/
    CORS_ORIGINS: str  # seznam, ločen z vejicami

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()