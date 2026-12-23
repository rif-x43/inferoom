import {
  actualStart,
  changeLabel,
  changeTone,
  changeToneClass,
  type Occurrence,
} from '@/features/calendar/model'
import { daysBetween, formatClock, formatDayShort, formatDuration } from '@/lib/time'
import { cn } from '@/lib/utils'

/** The class happening now (with progress) or the next one; otherwise a one-line fallback. */
export function NowNext({
  current,
  next,
  nowMinutes,
  fallback,
  upcoming,
  today,
}: {
  current: Occurrence | null
  next: Occurrence | null
  nowMinutes: number
  fallback: string
  /** The first class on a later day, for "Next: … tomorrow". */
  upcoming: Occurrence | undefined
  today: string
}) {
  const o = current ?? next
  if (!o) {
    return (
      <section className="rounded-lg border bg-card p-5">
        <p className="text-xl font-semibold">{fallback}</p>
        {upcoming && (
          <p className="mt-1 text-sm text-muted-foreground">
            Next: {upcoming.course?.code ?? upcoming.title}{' '}
            {daysBetween(today, upcoming.date) === 1
              ? 'tomorrow'
              : `on ${formatDayShort(upcoming.date)}`}{' '}
            at {formatClock(actualStart(upcoming))}
            {upcoming.room && `, room ${upcoming.room}`}.
          </p>
        )}
      </section>
    )
  }

  const start = actualStart(o)
  const end = o.end ?? start
  const progress = current ? Math.min(1, (nowMinutes - start) / Math.max(1, end - start)) : 0

  return (
    <section
      className="rounded-lg border bg-card p-5"
      aria-label={current ? 'Current class' : 'Next class'}
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent">
            {current
              ? `Now · ${formatDuration(end - nowMinutes)} left`
              : `Next · in ${formatDuration(start - nowMinutes)}`}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-pretty">{o.title}</p>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {[o.course?.code, `${formatClock(start)}–${formatClock(end)}`, o.teacher]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {o.change && (
            <p className={cn('mt-1 text-sm font-semibold', changeToneClass[changeTone(o.change)])}>
              {changeLabel(o.change)}
            </p>
          )}
        </div>
        {o.room && (
          <div className="shrink-0 text-right">
            <p className="text-xs text-faint">Room</p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{o.room}</p>
          </div>
        )}
      </div>
      {current && (
        <div
          className="mt-5 h-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Class progress"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${String(progress * 100)}%` }}
          />
        </div>
      )}
      {current && next && (
        <p className="mt-3 text-sm text-muted-foreground">
          Then {next.course?.code ?? next.title} at {formatClock(actualStart(next))}
          {next.room && ` in ${next.room}`}
        </p>
      )}
    </section>
  )
}
