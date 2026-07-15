import uuid
from pathlib import Path
from typing import List, Optional

from fastapi import UploadFile
from PIL import Image as PILImage

from app.config import settings
from app.models.schemas import ImageMeta


class StorageError(Exception):
    """Raised for validation / IO problems in the storage layer."""


def _ext(filename: str) -> str:
    return Path(filename).suffix.lower()


def _image_path(image_id: str) -> Optional[Path]:
    """Return the stored file path for an image id, or None if not found."""
    for p in settings.IMAGES_DIR.glob(f"{image_id}.*"):
        if p.is_file():
            return p
    return None


def _url_for(path: Path) -> str:
    return f"{settings.STATIC_IMAGES_URL}/{path.name}"


def _meta_from_path(path: Path, filename: Optional[str] = None) -> ImageMeta:
    with PILImage.open(path) as img:
        width, height = img.size
    return ImageMeta(
        id=path.stem,
        filename=filename or path.name,
        width=width,
        height=height,
        url=_url_for(path),
    )


async def save_upload(file: UploadFile) -> ImageMeta:
    """Validate and persist a single uploaded image. Returns its metadata."""
    ext = _ext(file.filename or "")
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise StorageError(f"Unsupported file type '{ext}'. Allowed: {sorted(settings.ALLOWED_EXTENSIONS)}")

    contents = await file.read()
    size_mb = len(contents) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_MB:
        raise StorageError(f"File too large ({size_mb:.1f} MB). Max {settings.MAX_UPLOAD_MB} MB.")

    image_id = uuid.uuid4().hex
    dest = settings.IMAGES_DIR / f"{image_id}{ext}"

    dest.write_bytes(contents)

    # Verify it is a real, openable image; clean up if not.
    try:
        with PILImage.open(dest) as img:
            img.verify()
    except Exception as exc:  # noqa: BLE001
        dest.unlink(missing_ok=True)
        raise StorageError(f"Corrupt or invalid image file: {exc}") from exc

    return _meta_from_path(dest, filename=file.filename)


async def save_uploads(files: List[UploadFile]) -> List[ImageMeta]:
    results: List[ImageMeta] = []
    for f in files:
        results.append(await save_upload(f))
    return results


def list_images() -> List[ImageMeta]:
    """All stored images, sorted by modified time (oldest first for stable nav)."""
    paths = [
        p for p in settings.IMAGES_DIR.iterdir()
        if p.is_file() and _ext(p.name) in settings.ALLOWED_EXTENSIONS
    ]
    paths.sort(key=lambda p: p.stat().st_mtime)
    return [_meta_from_path(p) for p in paths]


def get_image(image_id: str) -> Optional[ImageMeta]:
    path = _image_path(image_id)
    return _meta_from_path(path) if path else None


def get_image_path(image_id: str) -> Optional[Path]:
    """Raw filesystem path — used by the detector service for inference."""
    return _image_path(image_id)


def delete_image(image_id: str) -> bool:
    """Delete an image and its YOLO label file (if any). Returns True if image existed."""
    path = _image_path(image_id)
    if not path:
        return False
    path.unlink(missing_ok=True)

    label = settings.LABELS_DIR / f"{image_id}.txt"
    label.unlink(missing_ok=True)
    return True
