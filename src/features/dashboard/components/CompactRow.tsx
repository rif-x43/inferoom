import type { ReactNode } from 'react'
import { daysBetween } from '@/lib/time'
import { cn } from '@/lib/utils'

function countdown(today: string, date: string) {
  const days = daysBetween(today, date)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${String(days)} days`
}

/** One exam, deadline or change: a title, one meta line and a countdown. */
export function CompactRow({
  title,
  meta,
  date,
  today,
  onClick,
}: {
  title: ReactNode
  meta: string
  date: string
  today: string
  onClick: () => void
}) {
  const days = daysBetween(today, date)
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="-mx-2 flex min-h-row w-[calc(100%+1rem)] cursor-pointer items-start gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-hover active:bg-pressed"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-pretty">{title}</span>
          {meta && <span className="block text-xs text-muted-foreground">{meta}</span>}
        </span>
        <span
          className={cn(
            'shrink-0 text-xs tabular-nums',
            days <= 1 ? 'font-semibold text-foreground' : 'text-muted-foreground',
          )}
        >
          {countdown(today, date)}
        </span>
      </button>
    </li>
  )
}
