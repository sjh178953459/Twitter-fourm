from pathlib import Path

from pydantic_settings import BaseSettings,SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]

class Settings(BaseSettings):
    database_url : str
    jwt_secret : str
    jwt_algorithm : str = "HS256"
    access_token_expire_minutes:int = 60
    # 上传目录默认放在 backend/uploads，提交到 git 时会被忽略
    upload_dir: Path = BACKEND_DIR / "uploads"
    max_upload_size_mb: int = 5

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

# 所有文件共用的配置对象
settings = Settings()
