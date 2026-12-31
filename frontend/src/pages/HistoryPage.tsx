import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Eye, Search, Trash2 } from 'lucide-react'
import { FreshnessBadge } from '@/components/FreshnessBadge'
import {
  deleteInspection,
  getReportPdfUrl,
  listInspections,
  resolveMediaUrl,
} from '@/services/api'
import type { InspectionRecord } from '@/types/food'

export function HistoryPage() {
  const [items, setItems] = useState<InspectionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [freshnessFilter, setFreshnessFilter] = useState('ALL')

  async function load() {
    setLoading(true)
    try {
      const data = await listInspections(
        freshnessFilter !== 'ALL' ? { freshness: freshnessFilter } : undefined
      )
      setItems(data.items)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freshnessFilter])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) =>
        i.food_category.toLowerCase().includes(q) ||
        i.inspection_id.toLowerCase().includes(q) ||
        i.freshness_status.toLowerCase().includes(q)
    )
  }, [items, search])

  async function handleDelete(id: string) {
    await deleteInspection(id)
    setItems((prev) => prev.filter((item) => item.inspection_id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inspection History</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Browse, filter, inspect, or export PDF reports for past food quality scans.
          </p>
        </div>
        <Link
          to="/scanner"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
        >
          New Inspection
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by food category or inspection ID..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--accent-primary)]"
          />
        </div>
        <select
          value={freshnessFilter}
          onChange={(e) => setFreshnessFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
        >
          <option value="ALL">All Freshness Levels</option>
          <option value="Fresh">Fresh</option>
          <option value="Moderately Fresh">Moderately Fresh</option>
          <option value="Spoiled">Spoiled</option>
        </select>
      </div>

      {/* List */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
        {loading ? (
          <p className="p-8 text-center text-sm text-[var(--text-muted)]">Loading inspections...</p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--text-muted)]">
            No matching inspections found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Inspection ID</th>
                  <th className="px-4 py-3 font-medium">Freshness</th>
                  <th className="px-4 py-3 font-medium">Confidence</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((item) => (
                  <tr key={item.inspection_id} className="hover:bg-[var(--bg-secondary)]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveMediaUrl(item.image_url)}
                          alt={item.food_category}
                          className="h-10 w-10 rounded-lg border border-[var(--border-subtle)] object-cover"
                        />
                        <span className="font-medium">{item.food_category}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                      {item.inspection_id}
                    </td>
                    <td className="px-4 py-3">
                      <FreshnessBadge status={item.freshness_status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {(item.freshness_confidence * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/history/${item.inspection_id}`}
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <a
                          href={getReportPdfUrl(item.inspection_id)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
                          title="Download PDF"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.inspection_id)}
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
