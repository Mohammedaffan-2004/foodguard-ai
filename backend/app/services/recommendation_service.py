from typing import Dict, List
from app.schemas.inspection import FreshnessStatus, RecommendationSet

VISUAL_ONLY_DISCLAIMER = (
    "Visual AI inspection evaluates surface appearance only. It cannot detect invisible "
    "microbial contamination, pesticide residues, or internal spoilage and does not replace "
    "food safety testing."
)

CATEGORY_GUIDANCE: Dict[str, Dict[str, object]] = {
    "apple": {
        "storage_tips": [
            "Store apples in the refrigerator crisper drawer at 1-4 C away from strong-smelling foods.",
            "Keep apples separate from leafy greens, as ethylene gas accelerates wilting.",
        ],
        "refrigeration_guidance": "Refrigerate for optimal crispness; lasts 3-4 weeks chilled vs. 5-7 days at room temperature.",
        "preservation_tips": [
            "Remove any bruised apple immediately to prevent ethylene-driven spoilage in nearby fruit.",
            "Wash only right before eating to preserve the natural protective skin wax.",
        ],
    },
    "banana": {
        "storage_tips": [
            "Store ripe yellow bananas at cool room temperature away from direct sunlight.",
            "Hang bananas on a hook or lay them on a breathable surface to avoid pressure bruising.",
        ],
        "refrigeration_guidance": "Refrigerate only after reaching desired ripeness; skin may darken in the fridge while flesh stays fresh for 3-5 days.",
        "preservation_tips": [
            "Wrap banana stems in foil or beeswax wrap to slow ethylene release.",
            "Peel and freeze overripe bananas for smoothies or baking.",
        ],
    },
    "orange": {
        "storage_tips": [
            "Store oranges in a cool, well-ventilated mesh bag rather than a sealed plastic bag.",
            "Keep dry; trapped moisture encourages surface mold growth.",
        ],
        "refrigeration_guidance": "Lasts 1 week on the counter or up to 3-4 weeks in the refrigerator crisper.",
        "preservation_tips": [
            "Inspect stem ends periodically for soft spots or blue-green mold.",
            "Store away from moisture-heavy vegetables.",
        ],
    },
    "broccoli": {
        "storage_tips": [
            "Keep broccoli unwashed in a perforated produce bag inside the refrigerator crisper.",
            "Maintain high humidity with light airflow to prevent yellowing florets.",
        ],
        "refrigeration_guidance": "Refrigerate immediately at 1-4 C; best consumed within 3-5 days.",
        "preservation_tips": [
            "Trim stem ends slightly and mist lightly if florets begin to lose firmness.",
            "Blanch and freeze florets if you cannot use them within 5 days.",
        ],
    },
    "carrot": {
        "storage_tips": [
            "Remove leafy green tops before storing so moisture is not drawn out of the root.",
            "Store in the refrigerator crisper inside a breathable container or perforated bag.",
        ],
        "refrigeration_guidance": "Refrigerate at 1-4 C; stays crisp for 2-3 weeks when tops are removed.",
        "preservation_tips": [
            "Keep away from ethylene-producing fruits like apples and bananas to avoid bitterness.",
            "Submerge peeled carrots in fresh cold water (changed every 2 days) for extra crunch.",
        ],
    },
    "general": {
        "storage_tips": [
            "Store fresh produce in a clean, dry, and well-ventilated container appropriate to its type.",
            "Separate ethylene-producing fruits from ethylene-sensitive vegetables.",
        ],
        "refrigeration_guidance": "Most cut or leafy produce should be refrigerated at 1-4 C; intact tropical fruits prefer cool room temperature.",
        "preservation_tips": [
            "Wash produce right before consumption rather than before storage.",
            "Use older produce first (first-in, first-out) to minimize food waste.",
        ],
    },
}


class RecommendationService:
    """Generates food storage, handling, and safety guidance based on inspection output."""

    def build_recommendations(
        self,
        food_category: str,
        freshness_status: FreshnessStatus,
        confidence_score: float,
    ) -> RecommendationSet:
        key = food_category.lower()
        guide = CATEGORY_GUIDANCE.get(key, CATEGORY_GUIDANCE["general"])

        storage_tips: List[str] = list(guide["storage_tips"])  # type: ignore[arg-type]
        refrigeration_guidance: str = str(guide["refrigeration_guidance"])
        preservation_tips: List[str] = list(guide["preservation_tips"])  # type: ignore[arg-type]

        if freshness_status == "Fresh":
            handling_tips = [
                "Wash thoroughly under running potable water before slicing or eating.",
                "Store promptly using the recommended temperature and airflow conditions.",
            ]
            warnings: List[str] = []
        elif freshness_status == "Moderately Fresh":
            handling_tips = [
                "Prioritize consuming this item within 24-48 hours.",
                "Inspect for soft spots, odor, or surface discoloration before preparation; cooking is preferred if slightly soft.",
            ]
            warnings = [
                "Borderline freshness detected: check texture and smell manually before consumption."
            ]
        else:
            handling_tips = [
                "Do not consume if mold, foul odor, sliminess, or deep decay is present.",
                "Discard or compost spoiled produce away from fresh items to prevent cross-contamination.",
                "Clean and sanitize any bin or surface that contacted spoiled produce.",
            ]
            warnings = [
                "Visible spoilage indicators detected. Avoid eating spoiled produce and isolate it from fresh stock."
            ]

        if confidence_score < 0.60:
            warnings.append(
                "Model confidence is moderate/low. Retake the photo in bright, even lighting with a clear close-up."
            )

        return RecommendationSet(
            storage_tips=storage_tips,
            handling_tips=handling_tips,
            refrigeration_guidance=refrigeration_guidance,
            preservation_tips=preservation_tips,
            warnings=warnings,
            disclaimer=VISUAL_ONLY_DISCLAIMER,
        )


recommendation_service = RecommendationService()
