from typing import List

from fastapi import APIRouter, File, HTTPException, UploadFile, status

from app.models.schemas import ImageMeta, MessageResponse
from app.services import storage

router = APIRouter(prefix="/images", tags=["images"])


@router.post("/upload", response_model=List[ImageMeta], status_code=status.HTTP_201_CREATED)
async def upload_images(files: List[UploadFile] = File(...)):
    """Upload one or more images. Returns metadata for each stored image."""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided.")

    saved: List[ImageMeta] = []
    errors: List[str] = []
    for f in files:
        try:
            saved.append(await storage.save_upload(f))
        except storage.StorageError as exc:
            errors.append(f"{f.filename}: {exc}")

    if not saved:
        raise HTTPException(status_code=422, detail={"message": "All uploads failed", "errors": errors})

    return saved


@router.get("", response_model=List[ImageMeta])
def list_images():
    """List all uploaded images (oldest first)."""
    return storage.list_images()


@router.get("/{image_id}", response_model=ImageMeta)
def get_image(image_id: str):
    meta = storage.get_image(image_id)
    if meta is None:
        raise HTTPException(status_code=404, detail="Image not found.")
    return meta


@router.delete("/{image_id}", response_model=MessageResponse)
def delete_image(image_id: str):
    """Delete an image and its YOLO label file (if any)."""
    ok = storage.delete_image(image_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Image not found.")
    return MessageResponse(message=f"Image {image_id} deleted.")
