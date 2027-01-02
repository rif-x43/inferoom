import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import { DayRows } from '@/features/calendar/components/DayRows'
import {
  byTime,
  holidayOn,
  isStruck,
  offForHoliday,
  type Occurrence,
} from '@/features/calendar/model'
import { DayLabel } from '@/features/routine/components/DayLabel'
import { useTurn } from '@/features/routine/hooks/useMotion'
import type { Tone } from '@/features/routine/model'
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
  // Classes, exams and what's due. Other events live on the calendar.
  const items = onDate.filter(
    (o) =>
      o.kind === 'deadline' ||
      (o.start !== null &&
        (o.kind === 'class' || o.kind === 'exam') &&
        // A holiday cancels the day's classes: it says so once, not on every row.
        !(holiday && offForHoliday(o))),
  )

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
          <DayRows items={items} today={today} toneOf={toneOf} onOpen={onOpen} />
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
