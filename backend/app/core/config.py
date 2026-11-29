from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "KisanVoice"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # Optional LLM. The app must work when these are empty.
    llm_provider: str = ""        # "gemini" or "groq" or ""
    llm_model: str = ""           # set explicitly, e.g. a current Gemini or Groq model name
    gemini_api_key: str = ""
    groq_api_key: str = ""

    # Local SQLite persistence & weather cache
    db_path: str = "data/kisanvoice.db"
    weather_cache_seconds: int = 1800

    # Vision checkpoint name under backend/ml/artifacts (empty = auto-select multicrop if present)
    model_ckpt: str = ""
    # Untuned threshold for unmasked cross-crop mismatch check
    cross_crop_threshold: float = 0.70

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
