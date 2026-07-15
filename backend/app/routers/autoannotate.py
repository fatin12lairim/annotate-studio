from fastapi import APIRouter, HTTPException

from app.models.schemas import AutoAnnotateRequest, AutoAnnotateResponse
from app.services import detector, storage

router = APIRouter(prefix="/autoannotate", tags=["autoannotate"])


@router.post("/{image_id}", response_model=AutoAnnotateResponse)
def auto_annotate(image_id: str, payload: AutoAnnotateRequest):
    """
    Run the configured open-vocabulary detector on an image.
    `payload.classes` list index becomes the YOLO class_id for each detection.
    """
    path = storage.get_image_path(image_id)
    if path is None:
        raise HTTPException(status_code=404, detail="Image not found.")

    try:
        boxes = detector.detect(
            image_path=path,
            classes=payload.classes,
            box_threshold=payload.box_threshold,
            text_threshold=payload.text_threshold,
        )
    except detector.DetectorError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc

    return AutoAnnotateResponse(image_id=image_id, boxes=boxes)
