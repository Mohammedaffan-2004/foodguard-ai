import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { BoundingBoxPreview } from '@/components/BoundingBoxPreview'
import { FreshnessBadge } from '@/components/FreshnessBadge'
import { getInspection, getReportPdfUrl, resolveMediaUrl } from '@/services/api'
import type { InspectionRecord } from '@/types/food'

export function InspectionDetailPage() {
  const { inspectionId } = useParams<{ inspectionId: string }>()
  const [record, setRecord] = useState<InspectionRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!inspectionId) return
    getInspection(inspectionId)
      .then(setRecord)
      .catch(() => setError('Inspection record not found.'))
      .finally(() => setLoading(false))
  }, [inspectionId])

  if (loading) {
    return <p className="p-8 text-center text-sm text-[var(--text-muted)]">Loading inspection...</p>
  }
  if (error || !record) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-8 text-center">
        <p className="text-sm text-red-600">{error || 'Record not found.'}</p>
        <Link to="/history" className="mt-3 inline-block text-sm font-medium text-[var(--accent-primary)]">
          Back to History
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/history"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2 hover:bg-[var(--bg-tertiary)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-xs text-[var(--text-muted)]">{record.inspection_id}</p>
            <h1 className="text-xl font-bold">{record.food_category} Inspection</h1>
          </div>
        </div>
        <a
          href={getReportPdfUrl(record.inspection_id)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Download className="h-4 w-4" />
          Download PDF Report
        </a>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BoundingBoxPreview
          imageSrc={resolveMediaUrl(record.image_url)}
          detectedObjects={record.detected_objects}
        />

        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text-secondary)]">Freshness Status</span>
            <FreshnessBadge status={record.freshness_status} size="md" />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--text-secondary)]">Freshness Confidence</span>
            <span className="font-mono font-semibold">
              {(record.freshness_confidence * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--text-secondary)]">Inspected At</span>
            <span className="text-xs text-[var(--text-muted)]">
              {new Date(record.created_at).toLocaleString()}
            </span>
          </div>
          <p className="border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--text-secondary)]">
            {record.quality_summary}
          </p>
          <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-xs">
            <strong>Refrigeration:</strong> {record.recommendations.refrigeration_guidance}
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold">Storage Tips</p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {record.recommendations.storage_tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold">Handling Tips</p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {record.recommendations.handling_tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <p className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
            {record.recommendations.disclaimer}
          </p>
        </div>
      </div>
    </div>
  )
}
