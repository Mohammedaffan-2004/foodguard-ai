import gc
import logging
import threading
from typing import Dict, Optional, Tuple
import numpy as np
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

    def _heuristic_fallback(self, image: Image.Image) -> Tuple[FreshnessStatus, float, Dict[str, float]]:
        """Lightweight color-and-luminance fallback when deep model memory is constrained."""
        arr = np.asarray(image.convert("RGB").resize((96, 96)), dtype=np.float32) / 255.0
        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
        brightness = (r + g + b) / 3.0
        dark_spots = float(np.mean(brightness < 0.22))
        brown_spots = float(np.mean((r > g) & (g > b) & (brightness < 0.42)))
        vibrant = float(np.mean((np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)) > 0.22))
        spoil_score = min(0.95, max(0.05, 0.55 * dark_spots + 0.55 * brown_spots + 0.15 * (1.0 - vibrant)))
        fresh_prob = round(1.0 - spoil_score, 4)
        spoiled_prob = round(spoil_score, 4)
        if fresh_prob >= 0.72:
            return "Fresh", fresh_prob, {"fresh": fresh_prob, "spoiled": spoiled_prob}
        if fresh_prob >= 0.45:
            return "Moderately Fresh", round(max(fresh_prob, spoiled_prob), 4), {"fresh": fresh_prob, "spoiled": spoiled_prob}
        return "Spoiled", spoiled_prob, {"fresh": fresh_prob, "spoiled": spoiled_prob}

    def classify(self, image: Image.Image) -> Tuple[FreshnessStatus, float, Dict[str, float]]:
        """Run ResNet-18 inference (or fast visual analysis in constrained production) and return (status, confidence, probabilities)."""
        settings = get_settings()
        if settings.app_env == "production" and not settings.enable_heavy_torch_in_prod:
            return self._heuristic_fallback(image)

        try:
            import torch

            processor, model = self._get_model()
            rgb_image = image.convert("RGB")
            inputs = processor(images=rgb_image, return_tensors="pt")

            with torch.no_grad():
                outputs = model(**inputs)
                probs = torch.softmax(outputs.logits, dim=-1)[0]
            gc.collect()
        except Exception as exc:
            logger.warning("ResNet-18 inference unavailable, using visual fallback: %s", exc)
            return self._heuristic_fallback(image)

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
