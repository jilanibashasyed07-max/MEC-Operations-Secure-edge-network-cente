from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AI-Secured MEC Operations"
    secret_key: str = "development-only-change-me"
    algorithm: str = "HS256"
    access_token_minutes: int = 480
    database_url: str = "sqlite:///./mec.db"
    gemini_api_key: str = ""
    cors_origins: str = "http://localhost:5173"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()

