import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Apple,
  BarChart3,
  Camera,
  ClipboardList,
  FileText,
  Info,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { getHealth } from '@/services/api'
import { cn } from '@/utils/cn'

const NAV_ITEMS = [
  { to: '/', label: 'QC Overview', icon: LayoutDashboard },
  { to: '/scanner', label: 'Food Scanner', icon: Camera },
  { to: '/history', label: 'QC Ledger', icon: ClipboardList },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/about', label: 'System', icon: Info },
]

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [online, setOnline] = useState<boolean | null>(null)

  useEffect(() => {
    let active = true
    getHealth()
      .then(() => {
        if (active) setOnline(true)
      })
      .catch(() => {
        if (active) setOnline(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg-secondary)] text-[var(--text-primary)]">
      {/* ERP Top Command Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-700 to-amber-600 text-white shadow-xs">
                <Apple className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                  FoodGuard <span className="text-[var(--accent-primary)]">AI</span>
                </p>
                <p className="hidden text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] sm:block">
                  Food Safety &amp; Quality Control
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-semibold">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  online === true
                    ? 'bg-emerald-500'
                    : online === false
                      ? 'bg-amber-500'
                      : 'bg-amber-400 animate-pulse'
                )}
              />
              <span className="text-[var(--text-secondary)]">
                {online === true ? 'QC Engine Online' : online === false ? 'Engine Offline' : 'Waking Engine...'}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <NavLink
              to="/scanner"
              className="hidden items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] sm:inline-flex"
            >
              <Camera className="h-3.5 w-3.5" />
              New QC Scan
            </NavLink>
          </div>
        </div>

        {/* Desktop ERP Module Bar */}
        <div className="hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 lg:block">
          <nav className="mx-auto flex max-w-7xl items-center gap-1 px-4 sm:px-6">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors',
                    isActive
                      ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[var(--bg-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-[var(--bg-primary)] p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-sm font-bold">FoodGuard AI</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold',
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)]'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
