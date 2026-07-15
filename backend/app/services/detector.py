"""
Auto-annotate detector.

Exposes a single `detect()` entrypoint used by the autoannotate router, backed by a
swappable implementation (Grounding DINO / Florence-2 / YOLO-World) chosen via
settings.DETECTOR_BACKEND. The heavy model is lazy-loaded on first use so app startup
stays fast and environments without the ML deps can still run the rest of the API.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path
from typing import List, Optional

from app.config import settings
from app.models.schemas import Box


class DetectorError(Exception):
    """Raised when the model is unavailable or inference fails."""


class BaseDetector(ABC):
    @abstractmethod
    def detect(
        self,
        image_path: Path,
        classes: List[str],
        box_threshold: float,
        text_threshold: float,
    ) -> List[Box]:
        """Run open-vocabulary detection. `classes` index == YOLO class_id."""
        raise NotImplementedError


class GroundingDinoDetector(BaseDetector):
    """
    Grounding DINO via HuggingFace transformers.
    Model/processor are loaded once and cached on the instance.
    """

    def __init__(self) -> None:
        self._model = None
        self._processor = None

    def _ensure_loaded(self) -> None:
        if self._model is not None:
            return
        try:
            import torch  # noqa: F401
            from transformers import (
                AutoProcessor,
                AutoModelForZeroShotObjectDetection,
            )
        except ImportError as exc:  # noqa: BLE001
            raise DetectorError(
                "Auto-annotate dependencies not installed. "
                "Install torch and transformers (see requirements.txt)."
            ) from exc

        model_id = settings.DETECTOR_MODEL_ID
        self._processor = AutoProcessor.from_pretrained(model_id)
        self._model = AutoModelForZeroShotObjectDetection.from_pretrained(model_id)
        self._model.to(settings.DETECTOR_DEVICE)
        self._model.eval()

    def detect(
        self,
        image_path: Path,
        classes: List[str],
        box_threshold: float,
        text_threshold: float,
    ) -> List[Box]:
        import torch
        from PIL import Image as PILImage

        self._ensure_loaded()

        image = PILImage.open(image_path).convert("RGB")

        # Grounding DINO expects lowercase phrases separated by " . " ending in a period.
        prompt = ". ".join(c.strip().lower() for c in classes) + "."

        inputs = self._processor(images=image, text=prompt, return_tensors="pt")
        inputs = {k: v.to(settings.DETECTOR_DEVICE) for k, v in inputs.items()}

        with torch.no_grad():
            outputs = self._model(**inputs)

        # The post-processing signature changed across transformers versions:
        #   * <=4.50 : box_threshold + text_threshold, results["labels"] are strings
        #   * >=4.51 : `threshold` replaces box_threshold, string phrases moved to
        #              results["text_labels"] (results["labels"] became integer ids)
        # We try the new signature first and fall back to the old one so the app
        # works on both. See HF transformers #34926.
        try:
            results = self._processor.post_process_grounded_object_detection(
                outputs,
                inputs["input_ids"],
                threshold=box_threshold,
                text_threshold=text_threshold,
                target_sizes=[image.size[::-1]],  # (height, width)
            )[0]
        except TypeError:
            results = self._processor.post_process_grounded_object_detection(
                outputs,
                inputs["input_ids"],
                box_threshold=box_threshold,
                text_threshold=text_threshold,
                target_sizes=[image.size[::-1]],  # (height, width)
            )[0]

        # Prefer string phrases from "text_labels" (new); fall back to "labels" (old).
        phrases = results.get("text_labels", results.get("labels"))

        # Map each detected phrase back to a class_id via the input `classes` list.
        lowered = [c.strip().lower() for c in classes]

        boxes: List[Box] = []
        for score, label, box in zip(
            results["scores"], phrases, results["boxes"]
        ):
            class_id, class_name = self._match_class(str(label), lowered, classes)
            x1, y1, x2, y2 = (float(v) for v in box.tolist())
            boxes.append(
                Box(
                    class_id=class_id,
                    class_name=class_name,
                    x=max(0.0, x1),
                    y=max(0.0, y1),
                    w=max(1.0, x2 - x1),
                    h=max(1.0, y2 - y1),
                    confidence=float(score),
                )
            )
        return boxes

    @staticmethod
    def _match_class(
        label: str, lowered: List[str], original: List[str]
    ) -> tuple[int, str]:
        """
        Map a predicted phrase to the best class index. Grounding DINO may return
        partial/substring phrases, so fall back to substring matching, then index 0.
        """
        label_l = label.strip().lower()
        if label_l in lowered:
            i = lowered.index(label_l)
            return i, original[i]
        for i, c in enumerate(lowered):
            if c in label_l or label_l in c:
                return i, original[i]
        return 0, original[0]


_DETECTORS = {
    "grounding_dino": GroundingDinoDetector,
    # "florence2": Florence2Detector,     # add later behind same interface
    # "yolo_world": YoloWorldDetector,
}

_instance: Optional[BaseDetector] = None


def get_detector() -> BaseDetector:
    """Return the configured detector singleton (constructed on first call)."""
    global _instance
    if _instance is None:
        backend = settings.DETECTOR_BACKEND
        cls = _DETECTORS.get(backend)
        if cls is None:
            raise DetectorError(f"Unknown DETECTOR_BACKEND '{backend}'.")
        _instance = cls()
    return _instance


def detect(
    image_path: Path,
    classes: List[str],
    box_threshold: Optional[float] = None,
    text_threshold: Optional[float] = None,
) -> List[Box]:
    """Convenience entrypoint used by the router."""
    detector = get_detector()
    return detector.detect(
        image_path=image_path,
        classes=classes,
        box_threshold=box_threshold if box_threshold is not None else settings.DETECTOR_BOX_THRESHOLD,
        text_threshold=text_threshold if text_threshold is not None else settings.DETECTOR_TEXT_THRESHOLD,
    )
