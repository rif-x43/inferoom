import { BookOpen, CalendarClock, Clock, UserRound, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  actualStart,
  changeLabel,
  changeTone,
  changeToneClass,
  type Occurrence,
} from '@/features/calendar/model'
import { courseColorClasses, teacherNames } from '@/features/routine/model'
import { daysBetween, formatDayShort, formatDuration, formatTime } from '@/lib/time'
import { cn } from '@/lib/utils'

/** The class happening now (with progress) or the next one; otherwise a status and the next class on a later day. */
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
  /** The first class on a later day, shown under the status when today has none left. */
  upcoming: Occurrence | undefined
  today: string
}) {
  const o = current ?? next
  if (!o) {
    if (!upcoming) {
      return (
        <section className="rounded-lg border bg-card p-5">
          <p className="text-xl font-semibold">{fallback}</p>
        </section>
      )
    }
    const days = daysBetween(today, upcoming.date)
    return (
      <section className="rounded-lg border bg-card p-5">
        <div className="flex items-start justify-between gap-8">
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              <span className="text-accent">{fallback}</span>
              <span className="text-muted-foreground"> · Next class</span>
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-pretty">
              {upcoming.title}
            </p>
            <div className="mt-3 space-y-1 text-sm text-muted-foreground">
              {upcoming.course && (
                <Detail icon={BookOpen} className="font-semibold text-foreground">
                  {upcoming.course.code}
                </Detail>
              )}
              <Detail icon={CalendarClock} className="tabular-nums">
                {days === 1 ? 'Tomorrow' : formatDayShort(upcoming.date)},{' '}
                {formatTime(actualStart(upcoming))}
              </Detail>
            </div>
          </div>
          {upcoming.room && (
            <div className="shrink-0 text-right">
              <p className="text-xs text-muted-foreground">Room</p>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{upcoming.room}</p>
            </div>
          )}
        </div>
      </section>
    )
  }

  const start = actualStart(o)
  const end = o.end ?? start
  const progress = current ? Math.min(1, (nowMinutes - start) / Math.max(1, end - start)) : 0
  // The class on now takes its course's colour; the next one stays a plain card.
  const tint = current && o.course ? courseColorClasses[o.course.color] : null

  return (
    <section
      className={cn('rounded-lg border p-5', tint ? tint.block : 'bg-card')}
      aria-label={current ? 'Current class' : 'Next class'}
    >
      <div className="flex items-start justify-between gap-8">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold">
            {tint && <span className={cn('size-dot rounded-full', tint.dot)} aria-hidden="true" />}
            <span className={tint ? 'text-foreground' : 'text-accent'}>
              {current
                ? `Now · ${formatDuration(end - nowMinutes)} left`
                : `Next · in ${formatDuration(start - nowMinutes)}`}
            </span>
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-pretty">{o.title}</p>
          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            {o.course && (
              <Detail icon={BookOpen} className="font-semibold text-foreground">
                {o.course.code}
              </Detail>
            )}
            <Detail icon={Clock} className="tabular-nums">
              {formatTime(start)} – {formatTime(end)}
            </Detail>
            {o.teacher && (
              <Detail icon={UserRound}>
                {teacherNames(o.teacher).map((name) => (
                  <span key={name} className="block">
                    {name}
                  </span>
                ))}
              </Detail>
            )}
          </div>
          {o.change && (
            <p className={cn('mt-2 text-sm font-semibold', changeToneClass[changeTone(o.change)])}>
              {changeLabel(o.change)}
            </p>
          )}
        </div>
        {o.room && (
          <div className="shrink-0 text-right">
            <p className="text-xs text-muted-foreground">Room</p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{o.room}</p>
          </div>
        )}
      </div>
      {current && (
        <div
          className={cn(
            'mt-5 h-1 overflow-hidden rounded-full',
            tint ? 'bg-foreground/10' : 'bg-muted',
          )}
          role="progressbar"
          aria-label="Class progress"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={cn('h-full rounded-full', tint ? tint.rule : 'bg-accent')}
            style={{ width: `${String(progress * 100)}%` }}
          />
        </div>
      )}
      {current && next && (
        <p className="mt-3 text-sm text-muted-foreground">
          Then {next.course?.code ?? next.title} at {formatTime(actualStart(next))}
          {next.room && ` in ${next.room}`}
        </p>
      )}
    </section>
  )
}

/** One line of the card's details, icon first. The icon box is one text line tall, so a
 * list of teachers keeps the icon on the first name. */
function Detail({
  icon: Icon,
  className,
  children,
}: {
  icon: LucideIcon
  className?: string
  children: ReactNode
}) {
  return (
    <p className={cn('flex gap-2', className)}>
      <span className="flex h-5 shrink-0 items-center">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  )
}
