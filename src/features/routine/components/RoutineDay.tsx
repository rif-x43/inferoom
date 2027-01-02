import type { ReactNode } from 'react'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import {
  actualStart,
  attachExamsToClasses,
  byTime,
  holidayOn,
  isStruck,
  offForHoliday,
  type Occurrence,
} from '@/features/calendar/model'
import { DashboardRow } from '@/features/dashboard/components/DashboardRow'
import { DayLabel } from '@/features/routine/components/DayLabel'
import { useLinger, useTurn } from '@/features/routine/hooks/useMotion'
import { courseShade, toneClasses, type Tone } from '@/features/routine/model'
import { cn } from '@/lib/utils'
import { formatClock, formatDayLong, WEEKDAY_LONG, weekdayOf } from '@/lib/time'

type RoutineDayProps = {
  date: string
  /** The dates the strip offers, in week order. */
  dates: string[]
  /** Everything in the week holding `date`. */
  occurrences: Occurrence[]
  today: { date: string; minutes: number }
  onSelectDate: (date: string) => void
  /** The shown groups each class is for: one colour per group. */
  toneOf: (o: Occurrence) => Tone[]
  /** Opens a class's details (with the CT or quiz held in it). */
  onOpen: (o: Occurrence, exam?: Occurrence) => void
}

/**
 * One day: the week's days to pick from, then that day's classes, exams and deadlines as the
 * dashboard lists them. What's over is faded. Tapping one opens its details.
 */
export function RoutineDay({
  date,
  dates,
  occurrences,
  today,
  onSelectDate,
  toneOf,
  onOpen,
}: RoutineDayProps) {
  const turn = useTurn(date)
  const onDate = occurrences.filter((o) => o.date === date)
  const holiday = holidayOn(occurrences, date)
  // Classes and exams in time order, a CT folded into the class it's held in; then what's
  // due that day. Other events live on the calendar.
  const { items: timed, examFor } = attachExamsToClasses(
    onDate
      .filter((o) => o.start !== null && (o.kind === 'class' || o.kind === 'exam'))
      // A holiday cancels the day's classes: it says so once, not on every row.
      .filter((o) => !(holiday && offForHoliday(o)))
      .sort(byTime),
  )
  const items = [...timed, ...onDate.filter((o) => o.kind === 'deadline').sort(byTime)]

  // Rows carry their groups' colours, a stripe each, as in the week.
  const marker = (o: Occurrence) => {
    const tones = toneOf(o).map((t) => toneClasses('mark', t, courseShade(o.course?.code)))
    return tones.length > 0 ? tones : undefined
  }

  return (
    <div className="space-y-5">
      <div
        role="radiogroup"
        aria-label="Day"
        className="relative grid"
        style={{ gridTemplateColumns: `repeat(${String(dates.length)}, minmax(0, 1fr))` }}
      >
        {dates.includes(date) && (
          <span
            className="absolute inset-y-0 left-0 rounded-xl bg-selected transition-transform duration-500 ease-morph"
            style={{
              width: `${String(100 / dates.length)}%`,
              transform: `translateX(${String(dates.indexOf(date) * 100)}%)`,
            }}
            aria-hidden="true"
          />
        )}
        {dates.map((d) => (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={d === date}
            onClick={() => {
              onSelectDate(d)
            }}
            className={cn(
              'relative cursor-pointer rounded-xl py-2 text-center transition-colors',
              d !== date && 'hover:bg-hover',
            )}
          >
            <DayLabel date={d} today={today.date} />
          </button>
        ))}
      </div>

      <section
        key={date}
        aria-label={formatDayLong(date)}
        className={cn(turn !== 0 && 'animate-turn')}
        style={{ '--turn-x': `${String(turn * 32)}px` }}
      >
        {items.length > 0 ? (
          <FadingRows
            rows={items.map((o) => ({
              key: o.key,
              // What's due comes after the day's classes.
              at: (o.start ?? 0) + (o.kind === 'deadline' ? 24 * 60 : 0),
              node: (
                <DashboardRow
                  occurrence={o}
                  exam={examFor.get(o.key)}
                  phase={phaseOf(o, today)}
                  marker={marker(o)}
                  onClick={() => {
                    onOpen(o, examFor.get(o.key))
                  }}
                />
              ),
            }))}
          />
        ) : (
          <NoClasses
            date={date}
            holiday={holiday?.title ?? null}
            next={nextBusyDay(occurrences, date)}
            onSelectDate={onSelectDate}
          />
        )}
      </section>
    </div>
  )
}

/** Over, on now, or still to come. */
function phaseOf(o: Occurrence, today: { date: string; minutes: number }) {
  if (o.date !== today.date) return o.date < today.date ? 'past' : undefined
  if (o.start === null) return undefined
  const start = actualStart(o)
  const end = o.end ?? start
  if (end <= today.minutes) return 'past'
  return start <= today.minutes && !isStruck(o) ? 'now' : undefined
}

type Row = { key: string; at: number; node: ReactNode }

/** The day's rows in time order. When the filter changes, rows open up and close in place. */
function FadingRows({ rows }: { rows: Row[] }) {
  const { leaving, moved } = useLinger(rows)
  const shown = [
    ...rows.map((row) => ({ ...row, gone: false })),
    ...leaving.map((row) => ({ ...row, gone: true })),
  ].sort((a, b) => a.at - b.at)
  return shown.map(({ key, node, gone }) => (
    <div
      key={key}
      inert={gone}
      className={cn(
        'grid transition-all ease-morph',
        gone ? 'grid-rows-[0fr] opacity-0 duration-300' : 'grid-rows-[1fr] duration-500',
        moved && 'starting:grid-rows-[0fr] starting:opacity-0',
      )}
    >
      {/* Wide enough for the row's hover. */}
      <ul className="-mx-2 overflow-hidden px-2">{node}</ul>
    </div>
  ))
}

/** The first later date in the week with a class or an exam, for the empty state's shortcut. */
function nextBusyDay(occurrences: Occurrence[], after: string) {
  const later = occurrences
    .filter((o) => (o.kind === 'class' || o.kind === 'exam') && o.date > after && !isStruck(o))
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))
  const [first] = later
  if (!first) return null
  const count = later.filter((o) => o.date === first.date && o.kind === 'class').length
  // In a break there are only exams.
  const what = count === 0 ? first.title : count === 1 ? '1 class' : `${String(count)} classes`
  return { date: first.date, what, start: first.start ?? 0 }
}

function NoClasses({
  date,
  holiday,
  next,
  onSelectDate,
}: {
  date: string
  holiday: string | null
  next: { date: string; what: string; start: number } | null
  onSelectDate: (date: string) => void
}) {
  return (
    <EmptyState
      size="compact"
      title={holiday ? `No classes: ${holiday}` : `No classes on ${WEEKDAY_LONG[weekdayOf(date)]}`}
      message={
        next
          ? `${WEEKDAY_LONG[weekdayOf(next.date)]} has ${next.what}, from ${formatClock(next.start)}.`
          : 'Nothing else on the routine this week.'
      }
      action={
        next && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onSelectDate(next.date)
            }}
          >
            Show {WEEKDAY_LONG[weekdayOf(next.date)]}
          </Button>
        )
      }
    />
  )
}
