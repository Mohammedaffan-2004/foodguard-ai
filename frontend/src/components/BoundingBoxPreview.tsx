import type { DetectedFoodObject, FreshnessStatus } from '@/types/food'

interface BoundingBoxPreviewProps {
  imageSrc: string
  detectedObjects: DetectedFoodObject[]
  alt?: string
}

const BOX_COLORS: Record<FreshnessStatus, string> = {
  Fresh: '#16a34a',
  'Moderately Fresh': '#d97706',
  Spoiled: '#dc2626',
}

export function BoundingBoxPreview({
  imageSrc,
  detectedObjects,
  alt = 'Scanned food item',
}: BoundingBoxPreviewProps) {
  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tertiary)]">
      <img src={imageSrc} alt={alt} className="block max-h-[420px] w-full object-contain" />
      {detectedObjects.map((obj, idx) => {
        if (!obj.bbox) return null
        const color = BOX_COLORS[obj.freshness_status]
        return (
          <div
            key={`${obj.label}-${idx}`}
            style={{
              left: `${obj.bbox.x1 * 100}%`,
              top: `${obj.bbox.y1 * 100}%`,
              width: `${obj.bbox.width * 100}%`,
              height: `${obj.bbox.height * 100}%`,
              borderColor: color,
            }}
            className="pointer-events-none absolute border-2 rounded-md"
          >
            <span
              style={{ backgroundColor: color }}
              className="absolute -top-6 left-0 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-sm"
            >
              {obj.label} ({Math.round(obj.confidence * 100)}%) · {obj.freshness_status}
            </span>
          </div>
        )
      })}
    </div>
  )
}
