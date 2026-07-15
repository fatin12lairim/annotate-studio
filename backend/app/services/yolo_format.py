from pathlib import Path
from typing import List, Optional

from app.config import settings
from app.models.schemas import Box


def _label_path(image_id: str) -> Path:
    return settings.LABELS_DIR / f"{image_id}.txt"


def box_to_yolo_line(box: Box, img_w: int, img_h: int) -> str:
    """
    Convert a pixel-space Box (top-left x,y + w,h) to a YOLO line:
        <class_id> <x_center> <y_center> <width> <height>
    all normalized to 0..1 and clamped.
    """
    x_center = (box.x + box.w / 2) / img_w
    y_center = (box.y + box.h / 2) / img_h
    w_norm = box.w / img_w
    h_norm = box.h / img_h

    def clamp(v: float) -> float:
        return max(0.0, min(1.0, v))

    x_center, y_center = clamp(x_center), clamp(y_center)
    w_norm, h_norm = clamp(w_norm), clamp(h_norm)

    return f"{box.class_id} {x_center:.6f} {y_center:.6f} {w_norm:.6f} {h_norm:.6f}"


def yolo_line_to_box(line: str, img_w: int, img_h: int) -> Optional[Box]:
    """
    Parse one YOLO line back into a pixel-space Box.
    Returns None for blank/malformed lines.
    """
    parts = line.strip().split()
    if len(parts) != 5:
        return None
    try:
        class_id = int(float(parts[0]))
        x_center, y_center, w_norm, h_norm = (float(p) for p in parts[1:])
    except ValueError:
        return None

    w = w_norm * img_w
    h = h_norm * img_h
    x = x_center * img_w - w / 2
    y = y_center * img_h - h / 2

    return Box(
        class_id=class_id,
        x=max(0.0, x),
        y=max(0.0, y),
        w=w,
        h=h,
    )


def save_annotations(image_id: str, boxes: List[Box], img_w: int, img_h: int) -> Path:
    """Write boxes to <image_id>.txt in YOLO format. Empty list writes an empty file."""
    settings.LABELS_DIR.mkdir(parents=True, exist_ok=True)
    path = _label_path(image_id)
    lines = [box_to_yolo_line(b, img_w, img_h) for b in boxes]
    path.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
    return path


def load_annotations(image_id: str, img_w: int, img_h: int) -> List[Box]:
    """Read <image_id>.txt (if present) and return pixel-space boxes."""
    path = _label_path(image_id)
    if not path.exists():
        return []
    boxes: List[Box] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        box = yolo_line_to_box(line, img_w, img_h)
        if box is not None:
            boxes.append(box)
    return boxes


def has_annotations(image_id: str) -> bool:
    path = _label_path(image_id)
    return path.exists() and path.stat().st_size > 0
