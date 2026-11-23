from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Gatos da Corte API"
    app_env: str = "production"
    database_url: str = "postgresql+psycopg://gatos_app:change_me@localhost:5432/gatos_da_corte"
    cors_origins: str = "http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006,http://127.0.0.1:19006"
    storage_dir: str = "storage"
    admin_reset_code: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
