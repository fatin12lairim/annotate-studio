from pathlib import Path
from typing import List

from pydantic import computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


# Project root = backend/  (two levels up from this file: app/config.py -> app -> backend)
BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ---- App ----
    APP_NAME: str = "annotation-api"
    DEBUG: bool = True

    # ---- CORS ----
    # Stored as a plain comma-separated string. pydantic-settings tries to JSON-
    # decode List/dict fields read from .env, which breaks on bare comma lists,
    # so we keep this a str and expose the parsed list via `CORS_ORIGINS` below.
    # e.g. CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
    CORS_ORIGINS_RAW: str = "http://localhost:3000,http://127.0.0.1:3000"

    @computed_field  # type: ignore[prop-decorator]
    @property
    def CORS_ORIGINS(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS_RAW.split(",") if o.strip()]

    # ---- Storage paths ----
    DATA_DIR: Path = BASE_DIR / "app" / "data"
    IMAGES_DIR: Path = BASE_DIR / "app" / "data" / "images"
    LABELS_DIR: Path = BASE_DIR / "app" / "data" / "labels"

    # Public URL prefix where images are served (matches app.mount in main.py)
    STATIC_IMAGES_URL: str = "/static/images"

    # ---- Uploads ----
    ALLOWED_EXTENSIONS: set[str] = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
    MAX_UPLOAD_MB: int = 25

    # ---- Auto-annotate model ----
    # One of: "grounding_dino", "florence2", "yolo_world"
    DETECTOR_BACKEND: str = "grounding_dino"
    DETECTOR_MODEL_ID: str = "IDEA-Research/grounding-dino-base"
    DETECTOR_DEVICE: str = "cpu"  # "cuda" if a GPU is available
    DETECTOR_BOX_THRESHOLD: float = 0.35
    DETECTOR_TEXT_THRESHOLD: float = 0.25


settings = Settings()
