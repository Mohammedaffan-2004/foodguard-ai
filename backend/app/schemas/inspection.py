from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

FreshnessStatus = Literal["Fresh", "Moderately Fresh", "Spoiled"]


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float
    width: float
    height: float


class DetectedFoodObject(BaseModel):
    label: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    bbox: Optional[BoundingBox] = None
    freshness_status: FreshnessStatus
    freshness_confidence: float = Field(..., ge=0.0, le=1.0)
    freshness_probabilities: Dict[str, float] = Field(default_factory=dict)


class RecommendationSet(BaseModel):
    storage_tips: List[str]
    handling_tips: List[str]
    refrigeration_guidance: str
    preservation_tips: List[str]
    warnings: List[str]
    disclaimer: str


class ModelInfo(BaseModel):
    detector_model: str
    freshness_model: str
    detection_mode: str


class InspectionRecord(BaseModel):
    inspection_id: str
    image_url: str
    food_category: str
    freshness_status: FreshnessStatus
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    freshness_confidence: float = Field(..., ge=0.0, le=1.0)
    uncertainty_warning: Optional[str] = None
    quality_summary: str
    detected_objects: List[DetectedFoodObject] = Field(default_factory=list)
    recommendations: RecommendationSet
    model_info: ModelInfo
    created_at: str


class InspectionListResponse(BaseModel):
    items: List[InspectionRecord]
    total: int


class CategoryCount(BaseModel):
    category: str
    count: int


class FreshnessCount(BaseModel):
    status: str
    count: int


class DailyActivityPoint(BaseModel):
    date: str
    fresh: int
    moderately_fresh: int
    spoiled: int
    total: int


class AnalyticsSummary(BaseModel):
    total_inspections: int
    fresh_count: int
    moderately_fresh_count: int
    spoiled_count: int
    average_confidence: float
    category_distribution: List[CategoryCount]
    freshness_distribution: List[FreshnessCount]
    recent_activity: List[DailyActivityPoint]
    recent_inspections: List[InspectionRecord]
