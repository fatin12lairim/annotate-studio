from typing import List, Optional

from pydantic import BaseModel, Field


# ---------- Images ----------
class ImageMeta(BaseModel):
    """Metadata for an uploaded image."""
    id: str = Field(..., description="Unique image id (uuid, also the stored filename stem)")
    filename: str = Field(..., description="Original uploaded filename")
    width: int
    height: int
    url: str = Field(..., description="Public URL to fetch the image, e.g. /static/images/<id>.jpg")


# ---------- Boxes ----------
class Box(BaseModel):
    """
    A single bounding box in PIXEL coordinates relative to the image.
    (x, y) is the top-left corner; w, h are width/height in pixels.
    """
    id: Optional[str] = Field(None, description="Client-side box id; optional on save")
    class_id: int = Field(..., ge=0, description="Zero-based class index (YOLO)")
    class_name: Optional[str] = Field(None, description="Human-readable class label")
    x: float = Field(..., ge=0)
    y: float = Field(..., ge=0)
    w: float = Field(..., gt=0)
    h: float = Field(..., gt=0)
    confidence: Optional[float] = Field(None, ge=0, le=1, description="Set by auto-annotate")


# ---------- Annotations (save / load) ----------
class AnnotationSaveRequest(BaseModel):
    """Payload to persist annotations for one image as YOLO .txt."""
    image_width: int = Field(..., gt=0)
    image_height: int = Field(..., gt=0)
    boxes: List[Box] = Field(default_factory=list)


class AnnotationResponse(BaseModel):
    """Boxes returned for an image (loaded from YOLO .txt, converted to pixels)."""
    image_id: str
    boxes: List[Box] = Field(default_factory=list)


# ---------- Auto-annotate ----------
class AutoAnnotateRequest(BaseModel):
    """
    Request open-vocabulary detection on an image.
    `classes` maps detected phrases to class ids/names, e.g. ["dog", "person"].
    The list index is used as the YOLO class_id.
    """
    classes: List[str] = Field(..., min_length=1, description="Prompt phrases; index = class_id")
    box_threshold: Optional[float] = Field(None, ge=0, le=1)
    text_threshold: Optional[float] = Field(None, ge=0, le=1)


class AutoAnnotateResponse(BaseModel):
    image_id: str
    boxes: List[Box] = Field(default_factory=list)


# ---------- Generic ----------
class MessageResponse(BaseModel):
    message: str
