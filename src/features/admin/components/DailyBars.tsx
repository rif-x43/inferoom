import { useState } from 'react'
import type { AdminDay } from '@/features/admin/api/admin'
import { countOf, formatCount } from '@/features/admin/format'
import { formatDayMedium } from '@/lib/time'
import { cn } from '@/lib/utils'

type DailyBarsProps = {
  title: string
  days: AdminDay[]
  field: 'signups' | 'activity'
  /** Singular noun for one unit: 'sign-up', 'item'. */
  noun: string
}

/**
 * One series, one bar per day. Hover or tap a day to read it; screen readers get the
 * same numbers as a table.
 */
export function DailyBars({ title, days, field, noun }: DailyBarsProps) {
  const [active, setActive] = useState<number | null>(null)
  const values = days.map((d) => d[field])
  const max = Math.max(1, ...values)
  const total = values.reduce((sum, n) => sum + n, 0)
  const picked = active === null ? undefined : days[active]
  const first = days[0]

  return (
    <figure className="space-y-4 rounded-2xl border bg-card p-5">
      <figcaption>
        <span className="block text-sm text-muted-foreground">{title}</span>
        <span className="mt-1 block text-2xl font-semibold tracking-tight">
          {formatCount(total)}
        </span>
        <span className="mt-1 block text-xs text-faint tabular-nums">
          {picked
            ? `${formatDayMedium(picked.day)}: ${countOf(picked[field], noun)}`
            : 'In the last 30 days'}
        </span>
      </figcaption>

      <div
        className="flex h-32 items-end gap-[2px] border-b"
        aria-hidden="true"
        onPointerLeave={() => {
          setActive(null)
        }}
      >
        {days.map((d, i) => {
          const value = values[i] ?? 0
          return (
            <div
              key={d.day}
              className="flex h-full flex-1 items-end justify-center"
              onPointerMove={() => {
                setActive(i)
              }}
            >
              <div
                className={cn(
                  'w-full max-w-6 rounded-t-sm bg-primary transition-opacity',
                  active !== null && active !== i && 'opacity-40',
                )}
                // A day with any count stays visible next to a much taller one.
                style={{ height: value > 0 ? `${String(Math.max(4, (value / max) * 100))}%` : 0 }}
              />
            </div>
          )
        })}
      </div>

      <div className="flex justify-between text-xs text-faint tabular-nums" aria-hidden="true">
        {first && <span>{formatDayMedium(first.day)}</span>}
        <span>Today</span>
      </div>

      <table className="sr-only">
        <caption>{title}, per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{formatDayMedium(d.day)}</th>
              <td>{d[field]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
