import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  title: string
  message?: ReactNode
  /** The next thing to do. Every empty state should have one when the user can act. */
  action?: ReactNode
  /** compact = inside a list or column; default = a whole screen or section. */
  size?: 'default' | 'compact'
  className?: string
}

/** Typography plus a small orbit motif. No illustrations. */
export function EmptyState({
  title,
  message,
  action,
  size = 'default',
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-3',
        size === 'default' ? 'py-12' : 'py-6',
        className,
      )}
    >
      <OrbitMotif />
      <div className="space-y-1">
        <p className={cn('font-semibold', size === 'default' ? 'text-xl' : 'text-base')}>{title}</p>
        {message && <p className="max-w-md text-sm text-muted-foreground">{message}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap gap-2">{action}</div>}
    </div>
  )
}

/** A ring with one orbiting dot, echoing the logo without redrawing it. */
export function OrbitMotif({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-6', className)} aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" />
      <circle cx="17.66" cy="6.34" r="2" fill="var(--accent)" />
    </svg>
  )
}
