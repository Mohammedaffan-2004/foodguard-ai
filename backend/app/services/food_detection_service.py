import gc
import logging
import threading
from typing import Dict, List, Optional, Tuple
from PIL import Image
from app.core.config import get_settings
from app.schemas.inspection import BoundingBox

logger = logging.getLogger(__name__)

# COCO class IDs supported by pretrained YOLOv8n for fruits & vegetables
SUPPORTED_COCO_PRODUCE: Dict[int, str] = {
    46: "Banana",
    47: "Apple",
    49: "Orange",
    50: "Broccoli",
    51: "Carrot",
}


class RawDetection:
    def __init__(self, label: str, confidence: float, bbox: BoundingBox, crop: Image.Image) -> None:
        self.label = label
        self.confidence = confidence
        self.bbox = bbox
        self.crop = crop


class FoodDetectionService:
    """Detects supported fruits and vegetables using pretrained YOLOv8n."""

    def __init__(self) -> None:
        self._model = None
        self._lock = threading.Lock()
        self._load_error: Optional[str] = None

    def _get_model(self):
        if self._model is not None:
            return self._model
        with self._lock:
            if self._model is not None:
                return self._model
            try:
                from ultralytics import YOLO

                settings = get_settings()
                logger.info("Loading YOLOv8 model: %s", settings.yolo_model_name)
                self._model = YOLO(settings.yolo_model_name)
                self._load_error = None
            except Exception as exc:
                self._load_error = str(exc)
                logger.exception("Failed to load YOLOv8 model: %s", exc)
                raise
        return self._model

    def get_status(self) -> Dict[str, str]:
        settings = get_settings()
        return {
            "model": settings.yolo_model_name,
            "loaded": "yes" if self._model is not None else "lazy",
            "error": self._load_error or "",
            "supported_classes": ", ".join(SUPPORTED_COCO_PRODUCE.values()),
        }

    def detect_produce(self, image: Image.Image, conf_threshold: float = 0.30) -> Tuple[List[RawDetection], str]:
        """Run YOLOv8n on the image and return produce detections + mode (with fast prod fallback)."""
        settings = get_settings()
        if settings.app_env == "production" and not settings.enable_heavy_torch_in_prod:
            return [], "fast_visual_analysis"

        try:
            model = self._get_model()
            img_w, img_h = image.size
            results = model.predict(source=image, conf=conf_threshold, verbose=False)
        except Exception as exc:
            logger.warning("YOLOv8 inference unavailable, using full-image fallback: %s", exc)
            return [], "full_image_classification_fallback"

        detections: List[RawDetection] = []
        if results and len(results) > 0 and results[0].boxes is not None:
            boxes = results[0].boxes
            for idx in range(len(boxes)):
                cls_id = int(boxes.cls[idx].item())
                if cls_id not in SUPPORTED_COCO_PRODUCE:
                    continue
                conf = float(boxes.conf[idx].item())
                x1, y1, x2, y2 = boxes.xyxy[idx].tolist()
                x1_c = max(0, min(img_w - 1, int(x1)))
                y1_c = max(0, min(img_h - 1, int(y1)))
                x2_c = max(x1_c + 1, min(img_w, int(x2)))
                y2_c = max(y1_c + 1, min(img_h, int(y2)))

                crop = image.crop((x1_c, y1_c, x2_c, y2_c))
                bbox = BoundingBox(
                    x1=round(x1 / img_w, 4),
                    y1=round(y1 / img_h, 4),
                    x2=round(x2 / img_w, 4),
                    y2=round(y2 / img_h, 4),
                    width=round((x2 - x1) / img_w, 4),
                    height=round((y2 - y1) / img_h, 4),
                )
                detections.append(
                    RawDetection(
                        label=SUPPORTED_COCO_PRODUCE[cls_id],
                        confidence=round(conf, 4),
                        bbox=bbox,
                        crop=crop,
                    )
                )

        if detections:
            detections.sort(key=lambda d: d.confidence, reverse=True)
            gc.collect()
            return detections, "yolov8_object_detection"

        gc.collect()
        return [], "full_image_classification_fallback"


food_detection_service = FoodDetectionService()
