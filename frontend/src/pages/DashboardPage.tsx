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
import { getAnalytics, resolveMediaUrl } from '@/services/api'
import type { AnalyticsSummary } from '@/types/food'

const PIE_COLORS: Record<string, string> = {
  Fresh: '#16a34a',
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
      .catch(() => {
        if (active) setError('Unable to reach FoodGuard AI backend. Start FastAPI on port 8000.')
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
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
            <Sparkles className="h-3.5 w-3.5" />
            Intelligent Food Quality &amp; Freshness Detection
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome to FoodGuard AI</h1>
          <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
            Inspect fruits and vegetables using YOLOv8 object detection and ResNet-18 freshness
            classification, then get tailored storage and handling guidance.
          </p>
        </div>
        <Link
          to="/scanner"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)]"
        >
          <Camera className="h-4 w-4" />
          Quick Food Scan
        </Link>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiBox
          label="Total Inspections"
          value={loading ? '...' : String(analytics?.total_inspections ?? 0)}
          icon={<ScanLine className="h-5 w-5 text-[var(--accent-primary)]" />}
        />
        <KpiBox
          label="Fresh Produce"
          value={loading ? '...' : String(analytics?.fresh_count ?? 0)}
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
        />
        <KpiBox
          label="Moderately Fresh"
          value={loading ? '...' : String(analytics?.moderately_fresh_count ?? 0)}
          icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
        />
        <KpiBox
          label="Spoiled Detected"
          value={loading ? '...' : String(analytics?.spoiled_count ?? 0)}
          icon={<XCircle className="h-5 w-5 text-red-600" />}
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

      {/* Recent Inspections & Storage Tips */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Food Inspections</h2>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {analytics && analytics.recent_inspections.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {analytics.recent_inspections.map((item) => (
                <Link
                  key={item.inspection_id}
                  to={`/history/${item.inspection_id}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-[var(--bg-secondary)]"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(item.image_url)}
                      alt={item.food_category}
                      className="h-11 w-11 rounded-lg border border-[var(--border-subtle)] object-cover"
                    />
                    <div>
                      <p className="text-sm font-medium">{item.food_category}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden font-mono text-xs text-[var(--text-secondary)] sm:inline">
                      {(item.freshness_confidence * 100).toFixed(1)}%
                    </span>
                    <FreshnessBadge status={item.freshness_status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">No inspections recorded yet.</p>
              <Link
                to="/scanner"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Scan your first fruit or vegetable <ArrowRight className="h-4 w-4" />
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
