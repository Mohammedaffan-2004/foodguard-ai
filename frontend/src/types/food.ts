export type FreshnessStatus = 'Fresh' | 'Moderately Fresh' | 'Spoiled'

export interface BoundingBox {
  x1: number
  y1: number
  x2: number
  y2: number
  width: number
  height: number
}

export interface DetectedFoodObject {
  label: string
  confidence: number
  bbox: BoundingBox | null
  freshness_status: FreshnessStatus
  freshness_confidence: number
  freshness_probabilities: Record<string, number>
}

export interface RecommendationSet {
  storage_tips: string[]
  handling_tips: string[]
  refrigeration_guidance: string
  preservation_tips: string[]
  warnings: string[]
  disclaimer: string
}

export interface ModelInfo {
  detector_model: string
  freshness_model: string
  detection_mode: string
}

export interface InspectionRecord {
  inspection_id: string
  image_url: string
  food_category: string
  freshness_status: FreshnessStatus
  confidence_score: number
  freshness_confidence: number
  uncertainty_warning?: string | null
  quality_summary: string
  detected_objects: DetectedFoodObject[]
  recommendations: RecommendationSet
  model_info: ModelInfo
  created_at: string
}

export interface InspectionListResponse {
  items: InspectionRecord[]
  total: number
}

export interface CategoryCount {
  category: string
  count: number
}

export interface FreshnessCount {
  status: string
  count: number
}

export interface DailyActivityPoint {
  date: string
  fresh: number
  moderately_fresh: number
  spoiled: number
  total: number
}

export interface AnalyticsSummary {
  total_inspections: number
  fresh_count: number
  moderately_fresh_count: number
  spoiled_count: number
  average_confidence: number
  category_distribution: CategoryCount[]
  freshness_distribution: FreshnessCount[]
  recent_activity: DailyActivityPoint[]
  recent_inspections: InspectionRecord[]
}

export interface HealthResponse {
  status: string
  app_name: string
  environment: string
  database: string
  timestamp: string
}

export interface ModelStatusResponse {
  detector: {
    model: string
    loaded: string
    error: string
    supported_classes: string
  }
  freshness: {
    model: string
    loaded: string
    error: string
  }
}
