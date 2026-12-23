import { useId, type ReactNode } from 'react'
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

/**
 * A closed ring with a dot resting on it, echoing the logo without redrawing it. Static on
 * purpose: anything that spins means loading.
 */
export function OrbitMotif({ className }: { className?: string }) {
  const mask = useId()
  return (
    <svg viewBox="0 0 40 40" className={cn('size-10', className)} aria-hidden="true">
      <mask id={mask}>
        <rect width="40" height="40" fill="white" />
        {/* Cuts the ring where the dot sits, on any surface. */}
        <circle cx="29.9" cy="10.1" r="5.5" fill="black" />
      </mask>
      <circle
        cx="20"
        cy="20"
        r="14"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="2"
        mask={`url(#${mask})`}
      />
      <circle cx="29.9" cy="10.1" r="3.5" fill="var(--accent)" />
    </svg>
  )
}
