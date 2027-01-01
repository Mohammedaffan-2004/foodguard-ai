import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getAnalytics } from '@/services/api'
import type { AnalyticsSummary } from '@/types/food'

const STATUS_COLORS: Record<string, string> = {
  Fresh: '#16a34a',
  'Moderately Fresh': '#d97706',
  Spoiled: '#dc2626',
}

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAnalytics()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <p className="p-8 text-center text-sm text-[var(--text-muted)]">Loading analytics...</p>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Food Quality Analytics</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Visual breakdown of inspected produce categories, freshness distribution, and daily scan
          trends.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Inspections" value={String(data?.total_inspections ?? 0)} />
        <StatCard
          label="Average Freshness Confidence"
          value={`${((data?.average_confidence ?? 0) * 100).toFixed(1)}%`}
        />
        <StatCard
          label="Fresh Rate"
          value={
            data && data.total_inspections > 0
              ? `${Math.round((data.fresh_count / data.total_inspections) * 100)}%`
              : '0%'
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
          <h2 className="mb-4 text-base font-semibold">Freshness Breakdown</h2>
          {data && data.total_inspections > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.freshness_distribution}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {data.freshness_distribution.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#15803d'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-20 text-center text-sm text-[var(--text-muted)]">
              No QC inspections recorded yet — scan produce in Food Scanner to populate charts.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
          <h2 className="mb-4 text-base font-semibold">Produce Categories Inspected</h2>
          {data && data.category_distribution.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.category_distribution}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#15803d" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-20 text-center text-sm text-[var(--text-muted)]">
              No produce categories recorded yet.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
        <h2 className="mb-4 text-base font-semibold">Recent Daily Inspection Activity</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.recent_activity ?? []}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="fresh" name="Fresh" stackId="a" fill="#16a34a" />
              <Bar dataKey="moderately_fresh" name="Moderately Fresh" stackId="a" fill="#d97706" />
              <Bar dataKey="spoiled" name="Spoiled" stackId="a" fill="#dc2626" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
      <p className="text-xs font-medium text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  )
}
