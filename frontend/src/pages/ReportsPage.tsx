import { useEffect, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { FreshnessBadge } from '@/components/FreshnessBadge'
import { getAnalytics, getReportPdfUrl, listInspections } from '@/services/api'
import type { AnalyticsSummary, InspectionRecord } from '@/types/food'

export function ReportsPage() {
  const [records, setRecords] = useState<InspectionRecord[]>([])
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([listInspections({ limit: 50 }), getAnalytics()])
      .then(([listData, analyticsData]) => {
        setRecords(listData.items)
        setSummary(analyticsData)
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inspection Reports (PDF)</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Download structured PDF reports for individual produce inspections with freshness metrics
          and storage recommendations.
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <MiniStat label="Total Reports" value={summary.total_inspections} />
          <MiniStat label="Fresh" value={summary.fresh_count} />
          <MiniStat label="Moderately Fresh" value={summary.moderately_fresh_count} />
          <MiniStat label="Spoiled" value={summary.spoiled_count} />
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
        <h2 className="mb-4 text-base font-semibold">Available PDF Inspection Reports</h2>
        {loading ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">Loading reports...</p>
        ) : records.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">
            No inspections available yet. Scan a food item first to generate a PDF report.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {records.map((rec) => (
              <div
                key={rec.inspection_id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{rec.food_category}</span>
                      <FreshnessBadge status={rec.freshness_status} />
                    </div>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      {rec.inspection_id} · {new Date(rec.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <a
                  href={getReportPdfUrl(rec.inspection_id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-tertiary)]"
                >
                  <Download className="h-4 w-4 text-[var(--accent-primary)]" />
                  Download PDF
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  )
}
