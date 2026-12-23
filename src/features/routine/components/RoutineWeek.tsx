import type { CSSProperties, MouseEvent } from 'react'
import {
  attachExamsToClasses,
  byTime,
  changeLabel,
  changeTone,
  changeToneClass,
  isStruck,
  placeInLanes,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { courseColorClasses } from '@/features/routine/model'
import { formatClock, formatDayLong, formatSpan, WEEKDAY_SHORT, weekdayOf } from '@/lib/time'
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

/**
 * '8:00' over 'AM' on the first line and where the half of the day changes; bare times
 * ('8:50', '9:40') in between. Two short lines keep the gutter narrow.
 */
function tickLabel(minutes: number, previous: number | null) {
  const half = (m: number) => (Math.floor(m / 720) % 2 === 0 ? 'AM' : 'PM')
  const marked = previous === null || half(previous) !== half(minutes)
  return { time: formatClock(minutes), half: marked ? half(minutes) : null }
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
    return { date, onDate, placed: placeInLanes(blocks), examFor }
  })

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
    // Equal day columns that always fit the screen: a phone sees the whole week at once.
    <div className="pb-3">
      <div
        className="grid w-full"
        style={{ gridTemplateColumns: `2.5rem repeat(${String(dates.length)}, minmax(0, 1fr))` }}
      >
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
            <div key={date} className="min-w-0 px-1 pb-3 text-center">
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
        <div>
          <div className="relative" style={{ height }}>
            {ticks.map((m, i) => {
              const { time, half } = tickLabel(m, i === 0 ? null : (ticks[i - 1] ?? null))
              return (
                <span
                  key={m}
                  className={cn(
                    'absolute right-1 flex flex-col items-end text-xs leading-none text-faint tabular-nums',
                    i > 0 && '-translate-y-1/2',
                  )}
                  style={{ top: y(m) }}
                >
                  {time}
                  {half && <span className="mt-1">{half}</span>}
                </span>
              )
            })}
            {showNow && (
              <span
                className="absolute right-0 z-10 -translate-y-1/2 rounded-full bg-accent px-1 text-xs leading-5 font-semibold text-accent-foreground tabular-nums"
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
                    top: y(item.start ?? 0) + 1,
                    height: ((item.end ?? 0) - (item.start ?? 0)) * MINUTE_PX - 2,
                    left: `calc(${String((lane / lanes) * 100)}% + 1px)`,
                    width: `calc(${String(100 / lanes)}% - 2px)`,
                  }}
                  narrow={lanes > 1}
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

/**
 * A class in the grid: only its course code, split onto two lines ('CSE' over '2201'), on
 * a flat course tint. Room, group and any change are read out and shown in the class
 * dialog; the block marks a change with a dot and an exam with an outline.
 */
function Block({
  o,
  exam,
  style,
  narrow,
  onOpen,
}: {
  o: Occurrence
  /** A CT or quiz held in this class period. */
  exam: Occurrence | undefined
  style: CSSProperties
  /** Shares its time with parallel classes: the code runs down the block instead. */
  narrow: boolean
  onOpen: (o: Occurrence) => void
}) {
  const struck = isStruck(o)
  const isExam = o.kind === 'exam' || exam !== undefined
  const tone = o.change ? changeTone(o.change) : null
  const label = o.course?.code ?? o.title
  const words = o.course ? label.split(/\s+/) : [label]
  // Narrow lanes run the code down the block; a short class only has room for its number.
  const short = (o.end ?? 0) - (o.start ?? 0) < 75
  const lines = !narrow ? words : [short && words.length > 1 ? (words.at(-1) ?? label) : label]
  const spoken = [
    o.change ? changeLabel(o.change) : null,
    o.kind === 'exam' ? o.title : exam?.title,
    o.sectionName,
    o.room,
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
        'absolute z-0 flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-sm px-1 text-center text-xs leading-tight font-semibold transition-[filter] hover:brightness-110',
        o.course ? courseColorClasses[o.course.color].fill : 'bg-muted',
        isExam && 'ring-2 ring-status-exam ring-inset',
        struck && 'line-through opacity-40',
      )}
      style={style}
    >
      {lines.map((line, i) => (
        <span
          key={i}
          className={cn(
            'truncate',
            narrow ? 'max-h-full rotate-180 [writing-mode:vertical-rl]' : 'max-w-full',
          )}
        >
          {line}
        </span>
      ))}
      {tone && !struck && (
        <span
          className={cn(
            'absolute top-1 right-1 size-dot rounded-full bg-current',
            changeToneClass[tone],
          )}
          aria-hidden="true"
        />
      )}
      {spoken.length > 0 && <span className="sr-only">, {spoken.join(', ')}</span>}
    </button>
  )
}
