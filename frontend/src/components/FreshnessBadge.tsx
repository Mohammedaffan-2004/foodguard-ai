import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import type { FreshnessStatus } from '@/types/food'
import { cn } from '@/utils/cn'

interface FreshnessBadgeProps {
  status: FreshnessStatus
  size?: 'sm' | 'md'
}

export function FreshnessBadge({ status, size = 'sm' }: FreshnessBadgeProps) {
  const styles: Record<FreshnessStatus, string> = {
    Fresh: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    'Moderately Fresh':
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    Spoiled: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
  }

  const Icon =
    status === 'Fresh' ? CheckCircle2 : status === 'Moderately Fresh' ? AlertTriangle : XCircle

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        styles[status]
      )}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      {status}
    </span>
  )
}
