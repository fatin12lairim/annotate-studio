from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    AnnotationResponse,
    AnnotationSaveRequest,
    MessageResponse,
)
from app.services import storage, yolo_format

router = APIRouter(prefix="/annotations", tags=["annotations"])


@router.get("/{image_id}", response_model=AnnotationResponse)
def get_annotations(image_id: str):
    """Load YOLO annotations for an image and return them as pixel-space boxes."""
    meta = storage.get_image(image_id)
    if meta is None:
        raise HTTPException(status_code=404, detail="Image not found.")

    boxes = yolo_format.load_annotations(image_id, meta.width, meta.height)
    return AnnotationResponse(image_id=image_id, boxes=boxes)


@router.post("/{image_id}", response_model=MessageResponse)
def save_annotations(image_id: str, payload: AnnotationSaveRequest):
    """Persist boxes for an image as a YOLO .txt file."""
    meta = storage.get_image(image_id)
    if meta is None:
        raise HTTPException(status_code=404, detail="Image not found.")

    yolo_format.save_annotations(
        image_id=image_id,
        boxes=payload.boxes,
        img_w=payload.image_width,
        img_h=payload.image_height,
    )
    return MessageResponse(message=f"Saved {len(payload.boxes)} annotation(s) for {image_id}.")
