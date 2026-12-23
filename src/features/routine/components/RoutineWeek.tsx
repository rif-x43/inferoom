import type { CSSProperties, MouseEvent } from 'react'
import {
  attachExamsToClasses,
  byTime,
  changeLabel,
  changeShortLabel,
  changeTone,
  changeToneClass,
  isStruck,
  placeInLanes,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { courseColorClasses } from '@/features/routine/model'
import {
  formatClock,
  formatDayLong,
  formatSpan,
  formatTime,
  WEEKDAY_SHORT,
  weekdayOf,
} from '@/lib/time'
import { cn } from '@/lib/utils'

/** Vertical scale: a 50-minute class is 60 px, room enough for its code and room. */
const MINUTE_PX = 1.2

type RoutineWeekProps = {
  dates: string[]
  occurrences: Occurrence[]
  today: { date: string; minutes: number }
  /** Minutes between time lines: the classroom's class period. */
  period: number
  /** A time the lines pass through, so they fall on real period boundaries. */
  anchor: number
  /** Editors tap empty time to add a class. */
  onAdd?: (date: string, startMinutes: number) => void
  onOpen: (o: Occurrence) => void
}

/** The period lines that cover the week's classes; 8 AM–5 PM worth when it is empty. */
function axisOf(timed: Occurrence[], period: number, anchor: number) {
  let start = timed.length > 0 ? Infinity : 8 * 60
  let end = timed.length > 0 ? 0 : 17 * 60
  for (const o of timed) {
    start = Math.min(start, o.start ?? 0)
    end = Math.max(end, o.end ?? o.start ?? 0)
  }
  const first = anchor + Math.floor((start - anchor) / period) * period
  const last = anchor + Math.ceil((end - anchor) / period) * period
  return { first, last: Math.max(last, first + period) }
}

/** '8:00 AM', then bare times until the half of the day changes: '8:50', '9:40' … '12:10 PM'. */
function tickLabel(minutes: number, previous: number | null) {
  const half = (m: number) => Math.floor(m / 720) % 2
  return previous === null || half(previous) !== half(minutes)
    ? formatTime(minutes)
    : formatClock(minutes)
}

export function RoutineWeek({
  dates,
  occurrences,
  today,
  period,
  anchor,
  onAdd,
  onOpen,
}: RoutineWeekProps) {
  const timed = occurrences.filter((o) => o.start !== null && dates.includes(o.date))
  const { first, last } = axisOf(timed, period, anchor)
  const height = (last - first) * MINUTE_PX
  const y = (minutes: number) => (minutes - first) * MINUTE_PX
  const ticks = Array.from({ length: (last - first) / period + 1 }, (_, i) => first + i * period)
  const showNow = dates.includes(today.date) && today.minutes >= first && today.minutes <= last

  const days = dates.map((date) => {
    const onDate = occurrences.filter((o) => o.date === date)
    // A holiday cancels the day's classes; the label says so, struck blocks would be noise.
    const { items: blocks, examFor } = attachExamsToClasses(
      onDate.filter(
        (o) => o.start !== null && !(o.change?.kind === 'cancelled' && o.change.holiday !== null),
      ),
    )
    const placed = placeInLanes(blocks)
    const lanes = Math.max(1, ...placed.map((p) => p.lanes))
    return { date, onDate, placed, examFor, lanes }
  })
  // Days with parallel labs get wider columns, so each lane keeps room for a course code.
  const columns = days
    .map(
      ({ lanes }) =>
        `minmax(${String(7 + (lanes - 1) * 3.5)}rem, ${String(1 + (lanes - 1) * 0.5)}fr)`,
    )
    .join(' ')

  const gridlines = {
    backgroundImage: 'linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
    backgroundSize: `100% ${String(period * MINUTE_PX)}px`,
  }

  const addAt = (date: string) => (event: MouseEvent<HTMLDivElement>) => {
    if (!onAdd || event.target !== event.currentTarget) return
    const rect = event.currentTarget.getBoundingClientRect()
    const minutes = first + (event.clientY - rect.top) / MINUTE_PX
    // Snap to the period the tap landed in.
    onAdd(date, anchor + Math.floor((minutes - anchor) / period) * period)
  }

  return (
    <div className="-mx-page overflow-x-auto overflow-y-hidden pr-page pb-3 md:mx-0 md:pr-0">
      <div className="grid w-full" style={{ gridTemplateColumns: `4.5rem ${columns}` }}>
        {/* Day headers */}
        <div />
        {days.map(({ date, onDate }) => {
          const isToday = date === today.date
          const summary = summarizeDay(
            onDate.filter((o) => o.kind === 'class'),
            null,
          )
          const due = onDate.filter((o) => o.kind === 'deadline').sort(byTime)
          return (
            <div key={date} className="min-w-0 px-2 pb-3 text-center">
              <p
                className={cn(
                  'text-xs',
                  isToday ? 'font-semibold text-accent' : 'text-muted-foreground',
                )}
              >
                {WEEKDAY_SHORT[weekdayOf(date)]}
              </p>
              <p
                className={cn(
                  'mx-auto grid size-8 place-items-center rounded-full text-base font-semibold tabular-nums',
                  isToday && 'bg-accent text-accent-foreground',
                )}
                aria-label={formatDayLong(date)}
              >
                {Number(date.slice(8, 10))}
              </p>
              {summary.count > 0 && summary.first !== null && summary.last !== null && (
                <p className="mt-1 hidden text-xs text-faint tabular-nums md:block">
                  {summary.count} {summary.count === 1 ? 'class' : 'classes'} ·{' '}
                  {formatSpan(summary.first, summary.last)}
                </p>
              )}
              {due.map((o) => (
                <p key={o.key} className="mt-1 truncate text-xs text-muted-foreground">
                  Due · {o.title}
                </p>
              ))}
            </div>
          )
        })}

        {/* Time gutter */}
        <div className="sticky left-0 z-20 bg-background">
          <div className="relative" style={{ height }}>
            {ticks.map((m, i) => (
              <span
                key={m}
                className={cn(
                  'absolute right-2 text-xs whitespace-nowrap text-faint tabular-nums',
                  i > 0 && '-translate-y-1/2',
                )}
                style={{ top: y(m) }}
              >
                {tickLabel(m, i === 0 ? null : (ticks[i - 1] ?? null))}
              </span>
            ))}
            {showNow && (
              <span
                className="absolute right-1 z-10 -translate-y-1/2 rounded-full bg-accent px-2 text-xs leading-5 font-semibold text-accent-foreground tabular-nums"
                style={{ top: y(today.minutes) }}
              >
                {formatClock(today.minutes)}
              </span>
            )}
          </div>
        </div>

        {days.map(({ date, onDate, placed, examFor }) => {
          const isToday = date === today.date
          const holiday = onDate.find((o) => o.kind === 'holiday')
          return (
            <div
              key={date}
              className={cn(
                'relative min-w-0 border-t border-l',
                isToday && 'bg-tint-today',
                holiday && 'bg-tint-holiday',
                onAdd && 'cursor-copy',
              )}
              style={{ height, ...gridlines }}
              onClick={addAt(date)}
            >
              {holiday && (
                <span className="pointer-events-none absolute inset-x-0 top-0 p-3 text-center text-sm">
                  <span className="block font-semibold">Holiday</span>
                  <span className="text-muted-foreground">{holiday.title}</span>
                </span>
              )}
              {placed.map(({ item, lane, lanes }) => (
                <Block
                  key={item.key}
                  o={item}
                  exam={examFor.get(item.key)}
                  style={{
                    top: y(item.start ?? 0) + 2,
                    height: ((item.end ?? 0) - (item.start ?? 0)) * MINUTE_PX - 4,
                    left: `calc(${String((lane / lanes) * 100)}% + 3px)`,
                    width: `calc(${String(100 / lanes)}% - 5px)`,
                  }}
                  compact={lanes > 1}
                  onOpen={onOpen}
                />
              ))}
              {showNow && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-x-0 z-10 -translate-y-1/2',
                    isToday ? 'h-0.5 bg-accent' : 'h-px bg-accent/30',
                  )}
                  style={{ top: y(today.minutes) }}
                  aria-hidden="true"
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Block({
  o,
  exam,
  style,
  compact,
  onOpen,
}: {
  o: Occurrence
  /** A CT or quiz held in this class period. */
  exam: Occurrence | undefined
  style: CSSProperties
  /** Shares its time with parallel classes, so it is a narrow lane. */
  compact: boolean
  onOpen: (o: Occurrence) => void
}) {
  const struck = isStruck(o)
  const isExam = o.kind === 'exam' || exam !== undefined
  const tone = o.change ? changeTone(o.change) : null
  const label = o.course?.code ?? o.title
  const examTitle = o.kind === 'exam' ? o.title : exam?.title
  // One status line at most: what changed, else the exam, else room and group.
  const status =
    o.change && tone ? (
      <span className={cn('font-semibold', changeToneClass[tone])}>
        {changeShortLabel(o.change)}
      </span>
    ) : examTitle ? (
      <span className="font-semibold text-status-exam">{examTitle}</span>
    ) : null
  // Narrow lanes stack the group and room; wide blocks put them on one line.
  const details = compact
    ? [o.sectionName, o.room]
    : [[o.room, o.sectionName].filter(Boolean).join(' · ')]
  const spoken = [
    o.change ? changeLabel(o.change) : null,
    examTitle && o.change ? examTitle : null,
    status ? o.room : null,
    status ? o.sectionName : null,
    o.start !== null && o.end !== null ? formatSpan(o.start, o.end) : null,
  ].filter(Boolean)

  return (
    <button
      type="button"
      onClick={() => {
        onOpen(o)
      }}
      title={[label, o.sectionName, o.room].filter(Boolean).join(' · ')}
      className={cn(
        'absolute z-0 flex cursor-pointer flex-col overflow-hidden rounded-md border py-1 pr-1 pl-3 text-left text-xs transition-[filter] hover:brightness-110',
        o.course ? courseColorClasses[o.course.color].block : 'border-border bg-muted',
        isExam && 'border-status-exam',
        struck && 'opacity-55',
      )}
      style={style}
    >
      <span
        className={cn(
          'absolute inset-y-1 left-1 w-rule rounded-full',
          o.course ? courseColorClasses[o.course.color].rule : 'bg-border-strong',
        )}
        aria-hidden="true"
      />
      <span
        className={cn(
          'truncate font-semibold',
          !compact && 'text-sm',
          struck && 'line-through decoration-1',
        )}
      >
        {label}
      </span>
      {/* A status replaces the room: a room change names the new room itself. */}
      {status ? (
        <span className="truncate">{status}</span>
      ) : (
        details.map(
          (d, i) =>
            d && (
              <span key={i} className="truncate text-muted-foreground tabular-nums">
                {d}
              </span>
            ),
        )
      )}
      {spoken.length > 0 && <span className="sr-only">, {spoken.join(', ')}</span>}
    </button>
  )
}
