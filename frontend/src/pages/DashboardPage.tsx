import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Leaf,
  ScanLine,
  Sparkles,
  XCircle,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { FreshnessBadge } from '@/components/FreshnessBadge'
import { getAnalytics, getExportCsvUrl, getFriendlyApiError, resolveMediaUrl } from '@/services/api'
import type { AnalyticsSummary } from '@/types/food'

const PIE_COLORS: Record<string, string> = {
  Fresh: '#15803d',
  'Moderately Fresh': '#d97706',
  Spoiled: '#dc2626',
}

const STORAGE_TIPS = [
  {
    title: 'Separate Ethylene Producers',
    tip: 'Keep apples and bananas away from leafy greens and carrots to prevent premature wilting.',
  },
  {
    title: 'Wash Right Before Eating',
    tip: 'Excess surface moisture encourages mold growth during refrigerated storage.',
  },
  {
    title: 'First-In, First-Out',
    tip: 'Rotate older produce to the front of your refrigerator crisper to cut household food waste.',
  },
]

export function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAnalytics()
      .then((data) => {
        if (active) setAnalytics(data)
      })
      .catch((err) => {
        if (active) setError(getFriendlyApiError(err, 'Waking up Render AI backend — refresh in a few seconds if cold-starting.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* ERP Header */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <Sparkles className="h-3 w-3" />
            Food-Safety Quality Control ERP
          </div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">QC Operations &amp; Lot Ledger</h1>
          <p className="max-w-2xl text-xs text-[var(--text-secondary)] sm:text-sm">
            Real-time produce inspection, freshness grading, shelf-life triage, and audit-ready PDF/CSV reporting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={getExportCsvUrl()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
          >
            Export QC CSV
          </a>
          <Link
            to="/scanner"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Camera className="h-3.5 w-3.5" />
            New QC Scan
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* ERP KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiBox
          label="Total Lots Inspected"
          value={loading ? '...' : String(analytics?.total_inspections ?? 0)}
          icon={<ScanLine className="h-4 w-4 text-[var(--accent-primary)]" />}
        />
        <KpiBox
          label="Approved (Fresh)"
          value={loading ? '...' : String(analytics?.fresh_count ?? 0)}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
        />
        <KpiBox
          label="Quarantine (Moderate)"
          value={loading ? '...' : String(analytics?.moderately_fresh_count ?? 0)}
          icon={<AlertTriangle className="h-4 w-4 text-amber-600" />}
        />
        <KpiBox
          label="Rejected (Spoiled)"
          value={loading ? '...' : String(analytics?.spoiled_count ?? 0)}
          icon={<XCircle className="h-4 w-4 text-red-600" />}
        />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
          <h2 className="mb-4 text-base font-semibold">Freshness Distribution</h2>
          {analytics && analytics.total_inspections > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.freshness_distribution}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {analytics.freshness_distribution.map((entry) => (
                      <Cell key={entry.status} fill={PIE_COLORS[entry.status] || '#16a34a'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChartHint />
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
          <h2 className="mb-4 text-base font-semibold">Food Category Distribution</h2>
          {analytics && analytics.category_distribution.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.category_distribution}>
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#16a34a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChartHint />
          )}
        </div>
      </section>

      {/* ERP Quality Control Lot Ledger & Storage Tips */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Quality Control Lot Ledger</h2>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Full Ledger <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {analytics && analytics.recent_inspections.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-semibold">Lot ID</th>
                    <th className="py-2 pr-3 font-semibold">Produce</th>
                    <th className="py-2 pr-3 font-semibold">Freshness</th>
                    <th className="py-2 pr-3 font-semibold">Disposition</th>
                    <th className="py-2 pr-3 font-semibold">Shelf-Life Est.</th>
                    <th className="py-2 font-semibold">Conf.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                  {analytics.recent_inspections.map((item) => {
                    const disp =
                      item.freshness_status === 'Fresh'
                        ? { label: 'APPROVED', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                        : item.freshness_status === 'Moderately Fresh'
                          ? { label: 'QUARANTINE', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
                          : { label: 'REJECTED', cls: 'bg-red-50 text-red-700 border-red-200' }
                    const shelf =
                      item.freshness_status === 'Fresh'
                        ? '5–7 days'
                        : item.freshness_status === 'Moderately Fresh'
                          ? '1–2 days'
                          : '0 days (Discard)'
                    return (
                      <tr key={item.inspection_id} className="hover:bg-[var(--bg-secondary)]">
                        <td className="py-2.5 pr-3 font-mono font-semibold">
                          <Link
                            to={`/history/${item.inspection_id}`}
                            className="text-[var(--accent-primary)] hover:underline"
                          >
                            {item.inspection_id}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-3 font-medium">
                          <div className="flex items-center gap-2">
                            <img
                              src={resolveMediaUrl(item.image_url)}
                              alt={item.food_category}
                              className="h-7 w-7 rounded border border-[var(--border-subtle)] object-cover"
                            />
                            <span>{item.food_category}</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <FreshnessBadge status={item.freshness_status} />
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${disp.cls}`}>
                            {disp.label}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">{shelf}</td>
                        <td className="py-2.5 font-mono">{(item.freshness_confidence * 100).toFixed(1)}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">No QC lots inspected yet.</p>
              <Link
                to="/scanner"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Run your first QC produce scan <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="text-base font-semibold">Freshness Preservation Tips</h2>
          </div>
          <div className="space-y-3">
            {STORAGE_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">{tip.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{tip.tip}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function KpiBox({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--text-muted)]">{label}</span>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
    </div>
  )
}

function EmptyChartHint() {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-sm text-[var(--text-muted)]">
      Scan produce in the Food Scanner to populate charts.
    </div>
  )
}
