import logging
import threading
from typing import Dict, Optional, Tuple
from PIL import Image
from app.core.config import get_settings
from app.schemas.inspection import FreshnessStatus

logger = logging.getLogger(__name__)


class FreshnessService:
    """Classifies produce freshness using a pretrained ResNet-18 Hugging Face model."""

    def __init__(self) -> None:
        self._processor = None
        self._model = None
        self._lock = threading.Lock()
        self._load_error: Optional[str] = None

    def _get_model(self):
        if self._model is not None and self._processor is not None:
            return self._processor, self._model
        with self._lock:
            if self._model is not None and self._processor is not None:
                return self._processor, self._model
            try:
                from transformers import AutoImageProcessor, AutoModelForImageClassification

                settings = get_settings()
                logger.info("Loading freshness model: %s", settings.freshness_model_id)
                self._processor = AutoImageProcessor.from_pretrained(settings.freshness_model_id)
                self._model = AutoModelForImageClassification.from_pretrained(settings.freshness_model_id)
                self._model.eval()
                self._load_error = None
            except Exception as exc:
                self._load_error = str(exc)
                logger.exception("Failed to load freshness model: %s", exc)
                raise
        return self._processor, self._model

    def get_status(self) -> Dict[str, str]:
        settings = get_settings()
        return {
            "model": settings.freshness_model_id,
            "loaded": "yes" if self._model is not None else "lazy",
            "error": self._load_error or "",
        }

    def classify(self, image: Image.Image) -> Tuple[FreshnessStatus, float, Dict[str, float]]:
        """Run genuine ResNet-18 inference and return (status, confidence, probabilities)."""
        import torch

        processor, model = self._get_model()
        rgb_image = image.convert("RGB")
        inputs = processor(images=rgb_image, return_tensors="pt")

        with torch.no_grad():
            outputs = model(**inputs)
            probs = torch.softmax(outputs.logits, dim=-1)[0]

        id2label = model.config.id2label
        prob_map: Dict[str, float] = {}
        fresh_prob = 0.0
        spoiled_prob = 0.0

        for idx, score in enumerate(probs.tolist()):
            raw_label = str(id2label.get(idx, f"class_{idx}")).lower()
            prob_map[raw_label] = round(score, 4)
            if "fresh" in raw_label:
                fresh_prob += score
            elif "rotten" in raw_label or "spoil" in raw_label:
                spoiled_prob += score

        # Normalize in case labels use unexpected naming
        total = fresh_prob + spoiled_prob
        if total > 0:
            fresh_prob /= total
            spoiled_prob /= total
        else:
            fresh_prob = float(probs[0].item())
            spoiled_prob = 1.0 - fresh_prob

        if fresh_prob >= 0.75:
            status: FreshnessStatus = "Fresh"
            confidence = fresh_prob
        elif fresh_prob >= 0.45:
            status = "Moderately Fresh"
            confidence = max(fresh_prob, spoiled_prob)
        else:
            status = "Spoiled"
            confidence = spoiled_prob

        return (
            status,
            round(confidence, 4),
            {
                "fresh": round(fresh_prob, 4),
                "spoiled": round(spoiled_prob, 4),
            },
        )


freshness_service = FreshnessService()
