import type { CSSProperties, MouseEvent } from 'react'
import {
  attachDeadlinesToClasses,
  attachExamsToClasses,
  changeLabel,
  holidayOn,
  isStruck,
  offForHoliday,
  placeInLanes,
  type Occurrence,
} from '@/features/calendar/model'
import { DayLabel } from '@/features/routine/components/DayLabel'
import { useLinger, useTurn } from '@/features/routine/hooks/useMotion'
import { courseShade, toneClasses, type Tone } from '@/features/routine/model'
import { formatClock, formatSpan, weekdayOf } from '@/lib/time'
import { cn } from '@/lib/utils'

/** Vertical scale: a 50-minute class is 60 px, room enough for its code and room. */
const MINUTE_PX = 1.2

/** The folded corner of a class with an exam, a deadline or a change, in px. */
const FOLD = 14
const FOLDED = `polygon(0 0, calc(100% - ${String(FOLD)}px) 0, 100% ${String(FOLD)}px, 100% 100%, 0 100%)`

type RoutineWeekProps = {
  dates: string[]
  occurrences: Occurrence[]
  today: { date: string; minutes: number }
  /** Minutes between time lines: the classroom's class period. */
  period: number
  /** A time the lines pass through, so they fall on real period boundaries. */
  anchor: number
  /** The shown groups each class is for: one colour per group. */
  toneOf: (o: Occurrence) => Tone[]
  /** One group shows: blocks have room for the full code ('CSE 2201'). */
  fullCodes: boolean
  /** Editors tap empty time to add a class. */
  onAdd?: (date: string, startMinutes: number) => void
  /** Opens a class's details (with the CT or quiz held in it, and what's due for it). */
  onOpen: (o: Occurrence, exam?: Occurrence, due?: Occurrence[]) => void
}

/** When it ends; something without a length is drawn as long as a class. */
function endOf(o: Occurrence, period: number) {
  const start = o.start ?? 0
  return o.end !== null && o.end > start ? o.end : start + period
}

/** The period lines that cover the week's classes; 8 AM–5 PM worth when it is empty. */
function axisOf(timed: Occurrence[], period: number, anchor: number) {
  let start = timed.length > 0 ? Infinity : 8 * 60
  let end = timed.length > 0 ? 0 : 17 * 60
  for (const o of timed) {
    start = Math.min(start, o.start ?? 0)
    end = Math.max(end, endOf(o, period))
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
  toneOf,
  fullCodes,
  onAdd,
  onOpen,
}: RoutineWeekProps) {
  // A deadline is a moment, not a block: it folds the corner of its course's class.
  const timed = occurrences.filter(
    (o) => o.start !== null && o.kind !== 'deadline' && dates.includes(o.date),
  )
  const { first, last } = axisOf(timed, period, anchor)
  const height = (last - first) * MINUTE_PX
  const y = (minutes: number) => (minutes - first) * MINUTE_PX
  const ticks = Array.from({ length: (last - first) / period + 1 }, (_, i) => first + i * period)
  const turn = useTurn(dates[0] ?? '')
  const showNow = dates.includes(today.date) && today.minutes >= first && today.minutes <= last

  const days = dates.map((date) => {
    const onDate = occurrences.filter((o) => o.date === date)
    const holiday = holidayOn(occurrences, date)
    // A holiday cancels the day's classes; the label says so, struck blocks would be noise.
    const { items: blocks, examFor } = attachExamsToClasses(
      timed.filter((o) => o.date === date && !(holiday && offForHoliday(o))),
    )
    // A class several shown groups attend shows once per group, side by side, each in
    // its own colour.
    const copies = new Map<string, Copy>()
    const split = blocks.flatMap((o) =>
      toneOf(o).map((tone) => {
        // By its place on the routine, so the same class stays put from week to week.
        const place = o.slotId && o.change?.kind !== 'rescheduled' ? o.slotId : o.key
        const key = `${place}~${String(tone.group)}`
        copies.set(key, { o, tone })
        return { ...o, key, end: endOf(o, period) }
      }),
    )
    const dueFor = attachDeadlinesToClasses(onDate)
    return { date, holiday, placed: placeInLanes(split), copies, examFor, dueFor }
  })

  const gridlines = {
    // Faint period hairlines only: the blocks carry the colour.
    backgroundImage:
      'linear-gradient(to bottom, color-mix(in oklab, var(--border) 35%, transparent) 1px, transparent 1px)',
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
        {days.map(({ date }, i) => (
          <p
            key={date}
            className={cn('min-w-0 pb-3 text-center', turn !== 0 && 'animate-turn')}
            style={turnStyle(turn, i)}
          >
            <DayLabel date={date} today={today.date} />
          </p>
        ))}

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

        {days.map(({ date, ...day }) => (
          <DayColumn
            key={weekdayOf(date)}
            {...day}
            date={date}
            today={today}
            first={first}
            height={height}
            gridlines={gridlines}
            showNow={showNow}
            named={fullCodes}
            onAdd={onAdd && addAt(date)}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  )
}

/** Day labels come in from the side of the week they belong to, one after the other. */
const turnStyle = (turn: number, i: number) =>
  ({
    '--turn-x': `${String(turn * 16)}px`,
    animationDelay: `${String((turn < 0 ? -i : i) * 24 + (turn < 0 ? 120 : 0))}ms`,
  }) as CSSProperties

type Copy = { o: Occurrence; tone: Tone }

/** The tallest free stretch of a column, so a break's name stays clear of the exams in it. */
function widestGap(taken: (readonly [number, number])[], height: number) {
  let widest = { top: 0, height: 0 }
  let free = 0
  for (const [top, bottom] of [...taken, [height, height] as const].sort((a, b) => a[0] - b[0])) {
    if (top - free > widest.height) widest = { top: free, height: top - free }
    free = Math.max(free, bottom)
  }
  return { top: widest.top, bottom: height - widest.top - widest.height }
}

/** One day's classes. Classes that come, go or make room for each other do it in motion. */
function DayColumn({
  date,
  holiday,
  placed,
  copies,
  examFor,
  dueFor,
  today,
  first,
  height,
  gridlines,
  showNow,
  named,
  onAdd,
  onOpen,
}: {
  date: string
  holiday: Occurrence | undefined
  placed: { item: Occurrence; lane: number; lanes: number }[]
  copies: Map<string, Copy>
  examFor: Map<string, Occurrence>
  dueFor: Map<string, Occurrence[]>
  today: { date: string; minutes: number }
  /** Minutes at the top of the grid. */
  first: number
  height: number
  gridlines: CSSProperties
  showNow: boolean
  named: boolean
  onAdd?: (event: MouseEvent<HTMLDivElement>) => void
  onOpen: (o: Occurrence, exam?: Occurrence, due?: Occurrence[]) => void
}) {
  const y = (minutes: number) => (minutes - first) * MINUTE_PX
  const blocks = placed.flatMap(({ item, lane, lanes }) => {
    const copy = copies.get(item.key)
    if (!copy) return []
    const end = item.end ?? 0
    const block = {
      ...copy,
      exam: examFor.get(copy.o.key),
      due: dueFor.get(copy.o.key),
      past: date < today.date || (date === today.date && end <= today.minutes),
      lane,
      lanes,
      end,
    }
    return [{ key: item.key, ...block }]
  })
  const { leaving, moved } = useLinger(blocks)
  return (
    <div
      className={cn(
        'relative min-w-0',
        holiday && 'rounded-md bg-tint-holiday',
        onAdd && 'cursor-copy',
      )}
      style={{ height, ...gridlines }}
      onClick={onAdd}
    >
      {holiday && (
        // Runs up the column on a phone, where a day is narrower than most names.
        <span
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 text-center text-sm text-muted-foreground max-md:rotate-180 max-md:[writing-mode:vertical-rl]"
          style={widestGap(
            blocks.map((b) => [y(b.o.start ?? 0), y(b.end)] as const),
            height,
          )}
        >
          <span className="sr-only">No classes: </span>
          <span className="line-clamp-2 max-h-full max-w-full">{holiday.title}</span>
        </span>
      )}
      {[...leaving, ...blocks].map(({ key, lane, lanes, end, ...block }, i) => (
        <Block
          key={key}
          {...block}
          leaving={i < leaving.length}
          entering={moved}
          style={{
            top: y(block.o.start ?? 0) + 1,
            height: (end - (block.o.start ?? 0)) * MINUTE_PX - 2,
            left: `calc(${String((lane / lanes) * 100)}% + 2px)`,
            width: `calc(${String(100 / lanes)}% - 4px)`,
          }}
          narrow={lanes > 1}
          named={named}
          onOpen={onOpen}
        />
      ))}
      {showNow && (
        <span
          className={cn(
            'pointer-events-none absolute inset-x-0 z-10 -translate-y-1/2',
            date === today.date ? 'h-0.5 bg-accent' : 'h-px bg-accent/30',
          )}
          style={{ top: y(today.minutes) }}
          aria-hidden="true"
        />
      )}
    </div>
  )
}

/**
 * A class in the grid: its course number ('2201'), in its group's colour and its course's
 * shade. Classes already over sit back in a dark tint; when three or more groups show, the
 * block names its group too. Room, teacher and any change open in the class dialog; a
 * folded corner says there is an exam, a deadline, a change or a label.
 */
function Block({
  o,
  exam,
  due,
  tone,
  past,
  leaving,
  entering,
  style,
  narrow,
  named,
  onOpen,
}: {
  o: Occurrence
  /** A CT or quiz held in this class period. */
  exam: Occurrence | undefined
  /** What's due for this class's course that day. */
  due: Occurrence[] | undefined
  tone: Tone
  /** Already over, on an earlier day or earlier today. */
  past: boolean
  /** No longer shown: fades out where it was. */
  leaving: boolean
  /** Comes in after the page opened: fades in. */
  entering: boolean
  style: CSSProperties
  /** Shares its time with parallel classes: the number runs down the block instead. */
  narrow: boolean
  /** Show the full code, 'CSE' over '2201', when one group shows. */
  named: boolean
  onOpen: (o: Occurrence, exam?: Occurrence, due?: Occurrence[]) => void
}) {
  const struck = isStruck(o)
  const isExam = o.kind === 'exam' || exam !== undefined
  const folded = (isExam || due !== undefined || o.change !== null || o.label !== null) && !struck
  const code = o.course?.code ?? o.title
  // 'CSE 2201' reads as '2201': the department is the same all week.
  const label = o.course ? (code.split(/\s+/).at(-1) ?? code) : code
  // A narrow lane has room for the group's name too only when the class runs long.
  const short = (o.end ?? 0) - (o.start ?? 0) < 100
  const spoken = [
    o.label,
    o.change ? changeLabel(o.change) : null,
    o.kind === 'exam' ? o.title : exam?.title,
    ...(due ?? []).map((d) => `Due: ${d.title}`),
    o.sectionName,
    o.room,
    o.start !== null && o.end !== null ? formatSpan(o.start, o.end) : null,
  ].filter(Boolean)

  return (
    <button
      type="button"
      inert={leaving}
      onClick={() => {
        onOpen(o, exam, due)
      }}
      title={[code, o.sectionName, o.room].filter(Boolean).join(' · ')}
      className={cn(
        'absolute z-0 flex cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-md px-1 text-center text-xs leading-none transition-all duration-500 ease-morph hover:brightness-110',
        // Inside the block: the cut corner would clip a ring around it.
        'focus-visible:-outline-offset-2 focus-visible:outline-current',
        // Vertical text reads bottom to top: stack the name under the number that way.
        narrow && 'flex-col-reverse',
        // A name of its own needs the whole width of a phone's column.
        !o.course && 'px-0 tracking-tight',
        toneClasses(past ? 'past' : 'live', tone, courseShade(o.course?.code)),
        struck && 'line-through opacity-40',
        entering && 'starting:scale-90 starting:opacity-0',
        leaving && 'scale-90 opacity-0 duration-300',
      )}
      style={folded ? { ...style, clipPath: FOLDED } : style}
    >
      {named && !narrow && o.course ? (
        // 'CSE' over '2201': the full code fits a phone column on two short lines.
        code.split(/\s+/).map((word, i) => (
          <span key={i} className="max-w-full truncate font-semibold tabular-nums">
            {word}
          </span>
        ))
      ) : !narrow && !o.course ? (
        // A name of its own runs onto a second line.
        <span className="line-clamp-2 max-w-full leading-tight font-semibold wrap-break-word">
          {o.title}
        </span>
      ) : (
        <span
          className={cn(
            'truncate font-semibold tabular-nums',
            narrow ? 'max-h-full rotate-180 [writing-mode:vertical-rl]' : 'max-w-full',
          )}
        >
          {o.course ? label : code}
        </span>
      )}
      {tone.label && (!narrow || !short) && (
        <span
          className={cn(
            'truncate opacity-75',
            narrow ? 'max-h-full rotate-180 [writing-mode:vertical-rl]' : 'max-w-full',
          )}
        >
          {tone.label}
        </span>
      )}
      {folded && (
        <svg
          width={FOLD}
          height={FOLD}
          viewBox="0 0 14 14"
          className={cn(
            'absolute top-0 right-0 overflow-visible',
            past ? 'fill-current opacity-60' : 'tone-fold',
          )}
          aria-hidden="true"
        >
          {/* Fills the corner past the cut, so no sliver of the block shows along the fold. */}
          <path d="M0 -2V9Q0 14 5 14H16V-2Z" />
        </svg>
      )}
      <span className="sr-only">
        {o.course && label !== code ? `, ${code}` : ''}
        {spoken.length > 0 ? `, ${spoken.join(', ')}` : ''}
      </span>
    </button>
  )
}
