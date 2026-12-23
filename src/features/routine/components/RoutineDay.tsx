import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import { OccurrenceRow } from '@/features/calendar/components/OccurrenceRow'
import {
  attachExamsToClasses,
  byTime,
  keyDataLine,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { DayLabel } from '@/features/routine/components/DayLabel'
import { courseShade, toneClasses, type Tone } from '@/features/routine/model'
import { cn } from '@/lib/utils'
import { formatClock, formatDayLong, formatTime, WEEKDAY_LONG, weekdayOf } from '@/lib/time'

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
 * One day: the week's days to pick from, how long the day runs and how many classes it
 * holds, then the day's classes, exams and deadlines. Tapping one opens its details.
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
  const isToday = date === today.date
  const nowMinutes = isToday ? today.minutes : null
  const onDate = occurrences.filter((o) => o.date === date)
  const holiday = onDate.find((o) => o.kind === 'holiday')
  // Classes and exams in time order, a CT folded into the class it's held in; then what's
  // due that day. Other events live on the calendar.
  const { items: timed, examFor } = attachExamsToClasses(
    onDate
      .filter((o) => o.start !== null && (o.kind === 'class' || o.kind === 'exam'))
      .sort(byTime),
  )
  const items = [...timed, ...onDate.filter((o) => o.kind === 'deadline').sort(byTime)]
  // "4 classes, 1 quiz": the day's load, then when it runs.
  const examLine = keyDataLine(
    onDate.filter((o) => o.kind === 'exam'),
    ', ',
  )
  const summary = summarizeDay(
    timed.filter((o) => o.kind === 'class'),
    nowMinutes,
  )

  // From the first class or exam to the last one's end.
  const exams = timed.filter((o) => o.kind === 'exam' && o.start !== null)
  const starts = [summary.first, ...exams.map((o) => o.start)].filter((m) => m !== null)
  const ends = [summary.last, ...exams.map((o) => o.end ?? o.start)].filter((m) => m !== null)
  const span =
    starts.length > 0 && ends.length > 0
      ? { first: Math.min(...starts), last: Math.max(...ends) }
      : null
  const heading = [
    summary.count > 0 && `${String(summary.count)} ${summary.count === 1 ? 'class' : 'classes'}`,
    examLine,
  ]
    .filter(Boolean)
    .join(', ')

  // Classes carry their groups' colours, a stripe each, as in the week; exams and
  // deadlines keep theirs.
  const marker = (o: Occurrence) => {
    const tones = o.kind === 'class' && !examFor.has(o.key) ? toneOf(o) : []
    return tones.length > 0
      ? tones.map((t) => toneClasses('mark', t, courseShade(o.course?.code)))
      : undefined
  }

  return (
    <div className="space-y-5">
      <div
        role="radiogroup"
        aria-label="Day"
        className="grid"
        style={{ gridTemplateColumns: `repeat(${String(dates.length)}, minmax(0, 1fr))` }}
      >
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
              'cursor-pointer rounded-xl py-2 text-center transition-colors',
              d === date ? 'bg-selected' : 'hover:bg-hover',
            )}
          >
            <DayLabel date={d} today={today.date} />
          </button>
        ))}
      </div>

      <section aria-label={formatDayLong(date)} className="space-y-3">
        {holiday ? (
          <DayHeading title="Holiday" subtitle={holiday.title} />
        ) : (
          heading && (
            <DayHeading
              title={heading}
              subtitle={span ? `${formatTime(span.first)} – ${formatTime(span.last)}` : null}
            />
          )
        )}

        {items.length > 0 ? (
          <ul className="divide-y border-y">
            {items.map((o) => (
              <OccurrenceRow
                key={o.key}
                occurrence={o}
                exam={examFor.get(o.key)}
                nowMinutes={nowMinutes}
                brief
                withCode
                markerClass={marker(o)}
                onClick={() => {
                  onOpen(o, examFor.get(o.key))
                }}
              />
            ))}
          </ul>
        ) : (
          <NoClasses
            date={date}
            holiday={holiday?.title ?? null}
            next={nextClassDay(occurrences, date)}
            onSelectDate={onSelectDate}
          />
        )}
      </section>
    </div>
  )
}

/** The day's load as a title ('4 classes, 1 quiz') over when it runs. */
function DayHeading({ title, subtitle }: { title: string; subtitle: string | null }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground tabular-nums">{subtitle}</p>}
    </div>
  )
}

/** The first later date in the week that has a class, for the empty state's shortcut. */
function nextClassDay(occurrences: Occurrence[], after: string) {
  const later = occurrences
    .filter((o) => o.kind === 'class' && o.date > after && o.change?.kind !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))
  const [first] = later
  if (!first) return null
  const count = later.filter((o) => o.date === first.date).length
  return { date: first.date, count, start: first.start ?? 0 }
}

function NoClasses({
  date,
  holiday,
  next,
  onSelectDate,
}: {
  date: string
  holiday: string | null
  next: { date: string; count: number; start: number } | null
  onSelectDate: (date: string) => void
}) {
  return (
    <EmptyState
      size="compact"
      title={holiday ? `No classes: ${holiday}` : `No classes on ${WEEKDAY_LONG[weekdayOf(date)]}`}
      message={
        next
          ? `${WEEKDAY_LONG[weekdayOf(next.date)]} has ${String(next.count)} ${next.count === 1 ? 'class' : 'classes'}, from ${formatClock(next.start)}.`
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
