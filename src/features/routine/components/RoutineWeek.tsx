import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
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
import { formatClock, formatDayLong, formatDayShort, formatSpan, formatHour } from '@/lib/time'
import { cn } from '@/lib/utils'

/** Fixed row height; parallel labs split it evenly. */
const ROW_PX = 72
/** Phone width of an hour, so a 50-minute class still fits its code. */
const HOUR_PX_PHONE = 96
const HOUR_PX_MIN = 64
/** Day column on phones, including the page gutter it sits in. */
const DAY_COL_PX = 80

type RoutineWeekProps = {
  dates: string[]
  occurrences: Occurrence[]
  today: { date: string; minutes: number }
  /** Editors tap empty time to add a class. */
  onAdd?: (date: string, startMinutes: number) => void
  onOpen: (o: Occurrence) => void
}

/** Whole hours from the week's earliest start to its latest end; 8 AM–5 PM when empty. */
function axisOf(timed: Occurrence[]) {
  if (timed.length === 0) return { first: 8, last: 17 }
  let first = 24
  let last = 0
  for (const o of timed) {
    first = Math.min(first, Math.floor((o.start ?? 0) / 60))
    last = Math.max(last, Math.ceil((o.end ?? 0) / 60))
  }
  return { first, last: Math.max(last, first + 1) }
}

/** '8 AM', then bare hours until noon flips it: '9', '10', '11', '12 PM', '1'. */
function tickLabel(hour: number, index: number) {
  return index === 0 || hour === 12 ? formatHour(hour) : String(hour % 12 || 12)
}

export function RoutineWeek({ dates, occurrences, today, onAdd, onOpen }: RoutineWeekProps) {
  const timed = occurrences.filter((o) => o.start !== null && dates.includes(o.date))
  const { first, last } = axisOf(timed)
  const hours = last - first
  const axisStart = first * 60
  const span = hours * 60
  const pct = (minutes: number) => `${String(((minutes - axisStart) / span) * 100)}%`
  const showNow =
    dates.includes(today.date) && today.minutes >= axisStart && today.minutes <= axisStart + span

  const scroller = useRef<HTMLDivElement>(null)
  // Read by the scroll effect without re-running it on every 30 s tick.
  const focus = useRef(showNow ? today.minutes : axisStart)
  useEffect(() => {
    focus.current = showNow ? today.minutes : axisStart
  })
  const weekKey = dates.join(',')
  // Phones open the week scrolled to now (or the first class), not at the axis start.
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const trackWidth = el.scrollWidth - DAY_COL_PX
    el.scrollLeft = Math.max(
      0,
      ((focus.current - axisStart) / span) * trackWidth - el.clientWidth / 3,
    )
  }, [weekKey, axisStart, span])

  const gridlines = {
    backgroundImage: 'linear-gradient(to right, var(--border) 1px, transparent 1px)',
    backgroundSize: `${String(100 / hours)}% 100%`,
  }

  const addAt = (date: string) => (event: MouseEvent<HTMLDivElement>) => {
    if (!onAdd || event.target !== event.currentTarget) return
    const rect = event.currentTarget.getBoundingClientRect()
    const minutes = axisStart + ((event.clientX - rect.left) / rect.width) * span
    onAdd(date, Math.floor(minutes / 30) * 30)
  }

  return (
    <div ref={scroller} className="-mx-page overflow-x-auto md:mx-0">
      <div
        className="grid min-w-(--week-min) grid-cols-[5rem_minmax(0,1fr)] pr-page md:min-w-(--week-min-md) md:grid-cols-[5rem_minmax(0,1fr)_10rem] md:pr-0"
        style={{
          '--week-min': `${String(DAY_COL_PX + hours * HOUR_PX_PHONE)}px`,
          '--week-min-md': `calc(15rem + ${String(hours * HOUR_PX_MIN)}px)`,
        }}
      >
        {/* Hour ticks */}
        <div className="sticky left-0 z-20 bg-background" />
        <div className="relative h-7">
          {Array.from({ length: hours + 1 }, (_, i) => (
            <span
              key={i}
              className={cn(
                'absolute top-1 text-xs whitespace-nowrap text-faint tabular-nums',
                i === 0 ? '' : i === hours ? '-translate-x-full' : '-translate-x-1/2',
              )}
              style={{ left: `${String((i / hours) * 100)}%` }}
            >
              {tickLabel(first + i, i)}
            </span>
          ))}
          {showNow && (
            <span
              className="absolute top-1 z-10 -translate-x-1/2 rounded-full bg-accent px-2 text-xs leading-5 font-semibold text-accent-foreground tabular-nums"
              style={{ left: pct(today.minutes) }}
            >
              {formatClock(today.minutes)}
            </span>
          )}
        </div>
        <div className="hidden md:block" />

        {dates.map((date) => {
          const isToday = date === today.date
          const onDate = occurrences.filter((o) => o.date === date)
          const holiday = onDate.find((o) => o.kind === 'holiday')
          const due = onDate.filter((o) => o.kind === 'deadline')
          // A holiday cancels the day's classes; the label says so, struck blocks would be noise.
          const { items: blocks, examFor } = attachExamsToClasses(
            onDate.filter(
              (o) =>
                o.start !== null && !(o.change?.kind === 'cancelled' && o.change.holiday !== null),
            ),
          )
          const placed = placeInLanes(blocks)
          const summary = summarizeDay(
            onDate.filter((o) => o.kind === 'class'),
            null,
          )
          return (
            <div key={date} className="contents">
              <div className="sticky left-0 z-20 border-t bg-background">
                <div
                  className={cn(
                    'flex h-full flex-col justify-center pr-2 pl-page text-sm tabular-nums md:pl-2',
                    isToday ? 'bg-tint-today font-semibold text-accent' : 'text-muted-foreground',
                  )}
                  style={{ height: ROW_PX }}
                >
                  <span aria-label={formatDayLong(date)}>{formatDayShort(date)}</span>
                </div>
              </div>

              <div
                className={cn(
                  'relative border-t',
                  isToday && 'bg-tint-today',
                  holiday && 'bg-tint-holiday',
                  onAdd && 'cursor-copy',
                )}
                style={{ height: ROW_PX, ...gridlines }}
                onClick={addAt(date)}
              >
                {holiday && (
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-4 text-sm">
                    <span className="font-semibold">Holiday</span>
                    <span className="text-muted-foreground">&nbsp;· {holiday.title}</span>
                  </span>
                )}
                {placed.map(({ item, lane, lanes }) => (
                  <Block
                    key={item.key}
                    o={item}
                    exam={examFor.get(item.key)}
                    style={{
                      left: pct(item.start ?? 0),
                      width: `calc(${pct((item.end ?? 0) - (item.start ?? 0) + axisStart)} - 2px)`,
                      top: (lane * ROW_PX) / lanes + 3,
                      height: ROW_PX / lanes - 6,
                    }}
                    compact={lanes > 1}
                    onOpen={onOpen}
                  />
                ))}
                {showNow && (
                  <span
                    className={cn(
                      'pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2',
                      isToday ? 'w-0.5 bg-accent' : 'w-px bg-accent/30',
                    )}
                    style={{ left: pct(today.minutes) }}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="hidden border-t py-2 pl-4 text-xs text-faint md:block">
                {summary.count > 0 && summary.first !== null && summary.last !== null && (
                  <p className="tabular-nums">
                    {summary.count} {summary.count === 1 ? 'class' : 'classes'} ·{' '}
                    {formatSpan(summary.first, summary.last)}
                  </p>
                )}
                {due.sort(byTime).map((o) => (
                  <p key={o.key} className="text-muted-foreground">
                    Due · {o.title}
                  </p>
                ))}
              </div>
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
  const detail = [o.room, o.sectionName].filter(Boolean).join(' · ')
  // Parallel lanes are narrow: only lab-length blocks have room for the room.
  const long = (o.end ?? 0) - (o.start ?? 0) >= 90
  // The visible text names the button; screen readers also hear what didn't fit.
  const roomShown = compact ? !status && long : !status
  const spoken = [
    o.change ? changeLabel(o.change) : null,
    examTitle && o.change ? examTitle : null,
    !roomShown ? o.room : null,
    !compact && status ? o.sectionName : null,
    o.start !== null && o.end !== null ? formatSpan(o.start, o.end) : null,
  ].filter(Boolean)

  return (
    <button
      type="button"
      onClick={() => {
        onOpen(o)
      }}
      className={cn(
        'absolute z-0 flex cursor-pointer flex-col justify-center overflow-hidden rounded-md border pr-2 pl-3 text-left whitespace-nowrap transition-[filter] hover:brightness-110',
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
      {compact ? (
        <span className="flex min-w-0 items-baseline gap-2 text-xs">
          <span className={cn('font-semibold', struck && 'line-through decoration-1')}>
            {label}
          </span>
          {o.sectionName && <span className="text-muted-foreground">{o.sectionName}</span>}
          {status ??
            (long && o.room && (
              <span className="text-muted-foreground tabular-nums">{o.room}</span>
            ))}
        </span>
      ) : (
        <>
          <span className={cn('text-sm font-semibold', struck && 'line-through decoration-1')}>
            {label}
          </span>
          {/* A status replaces the room line: a room change names the new room itself. */}
          {status ? (
            <span className="text-xs">{status}</span>
          ) : (
            detail && <span className="text-xs text-muted-foreground tabular-nums">{detail}</span>
          )}
        </>
      )}
      {spoken.length > 0 && <span className="sr-only">, {spoken.join(', ')}</span>}
    </button>
  )
}
