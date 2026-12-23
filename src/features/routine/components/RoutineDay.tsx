import { EmptyState } from '@/components/states/EmptyState'
import { SectionHeader } from '@/components/SectionHeader'
import { Button } from '@/components/ui/button'
import { OccurrenceRow } from '@/features/calendar/components/OccurrenceRow'
import {
  actualStart,
  attachExamsToClasses,
  byTime,
  changeLabel,
  changeTone,
  changeToneClass,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import {
  daysBetween,
  formatClock,
  formatDayLong,
  formatDayShort,
  formatDuration,
  formatSpan,
  WEEKDAY_LONG,
  weekdayOf,
} from '@/lib/time'
import { cn } from '@/lib/utils'

type RoutineDayProps = {
  date: string
  /** The dates the strip offers, in week order. */
  dates: string[]
  /** Everything in the week holding `date`. */
  occurrences: Occurrence[]
  /** Today onwards, for the next exam and what's due. undefined while loading. */
  upcoming: Occurrence[] | undefined
  today: { date: string; minutes: number }
  onSelectDate: (date: string) => void
  /** Editors open the class's routine slot. */
  onOpen?: (o: Occurrence) => void
}

export function RoutineDay({
  date,
  dates,
  occurrences,
  upcoming,
  today,
  onSelectDate,
  onOpen,
}: RoutineDayProps) {
  const isToday = date === today.date
  const nowMinutes = isToday ? today.minutes : null
  const onDate = occurrences.filter((o) => o.date === date)
  const { items: timed, examFor } = attachExamsToClasses(
    onDate.filter((o) => o.start !== null).sort(byTime),
  )
  const allDay = onDate.filter((o) => o.start === null)
  const summary = summarizeDay(
    timed.filter((o) => o.kind === 'class'),
    nowMinutes,
  )
  const holiday = allDay.find((o) => o.kind === 'holiday')

  return (
    <div className="space-y-5">
      <DayStrip dates={dates} selected={date} today={today.date} onSelect={onSelectDate} />

      <div className="grid gap-8 wide:grid-cols-[minmax(0,1fr)_18rem] wide:gap-12">
        <section aria-label={formatDayLong(date)} className="min-w-0 space-y-3">
          <DaySummaryLine date={date} summary={summary} nowMinutes={nowMinutes} />

          {allDay.length > 0 && (
            <ul className="space-y-1">
              {allDay.map((o) => (
                <li
                  key={o.key}
                  className={cn(
                    'rounded-md px-3 py-2 text-sm',
                    o.kind === 'holiday' ? 'bg-tint-holiday' : 'bg-muted',
                  )}
                >
                  <span className="font-semibold">
                    {o.kind === 'holiday' ? 'Holiday' : o.kind === 'deadline' ? 'Due' : 'All day'}
                  </span>
                  <span className="text-muted-foreground"> · {o.title}</span>
                </li>
              ))}
            </ul>
          )}

          {timed.length > 0 ? (
            <ul className="divide-y border-y">
              {timed.map((o) => (
                <OccurrenceRow
                  key={o.key}
                  occurrence={o}
                  exam={examFor.get(o.key)}
                  nowMinutes={nowMinutes}
                  onClick={
                    onOpen && o.slotId
                      ? () => {
                          onOpen(o)
                        }
                      : undefined
                  }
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

        <DayAside date={date} classes={timed} upcoming={upcoming} today={today.date} />
      </div>
    </div>
  )
}

function DayStrip({
  dates,
  selected,
  today,
  onSelect,
}: {
  dates: string[]
  selected: string
  today: string
  onSelect: (date: string) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Day"
      className="-mx-page flex [scrollbar-width:none] gap-1 overflow-x-auto px-page"
    >
      {dates.map((d) => {
        const active = d === selected
        return (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              onSelect(d)
            }}
            className={cn(
              'relative h-control shrink-0 cursor-pointer rounded-full px-4 text-sm tabular-nums transition-colors',
              active
                ? 'bg-selected font-semibold text-foreground'
                : 'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
            )}
          >
            {formatDayShort(d)}
            {d === today && (
              <span
                className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent"
                aria-label="today"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

function DaySummaryLine({
  date,
  summary,
  nowMinutes,
}: {
  date: string
  summary: ReturnType<typeof summarizeDay>
  nowMinutes: number | null
}) {
  const parts: string[] = [formatDayLong(date)]
  if (summary.count > 0 && summary.first !== null && summary.last !== null) {
    parts.push(
      `${String(summary.count)} ${summary.count === 1 ? 'class' : 'classes'}`,
      formatSpan(summary.first, summary.last),
    )
  }
  const next = summary.current ? null : summary.next
  return (
    <p className="text-sm text-muted-foreground">
      {parts.join(' · ')}
      {next && nowMinutes !== null && (
        <>
          {' · '}
          <span className="text-foreground">
            Next {next.course?.code ?? next.title} in{' '}
            {formatDuration(actualStart(next) - nowMinutes)}
          </span>
        </>
      )}
      {summary.count > 0 && nowMinutes !== null && !summary.current && !summary.next && (
        <> · Done for the day</>
      )}
    </p>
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

/** Desktop right column (below the list on phones): changes, the next exam, what's due. */
function DayAside({
  date,
  classes,
  upcoming,
  today,
}: {
  date: string
  classes: Occurrence[]
  upcoming: Occurrence[] | undefined
  today: string
}) {
  const changes = classes.filter((o) => o.change && o.change.kind !== 'tentative')
  const exams = (upcoming ?? []).filter((o) => o.kind === 'exam' && o.change?.kind !== 'cancelled')
  const nextExam = exams.sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))[0]
  const due = (upcoming ?? [])
    .filter((o) => o.kind === 'deadline' && daysBetween(today, o.date) <= 7)
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))

  return (
    <aside className="space-y-6">
      {changes.length > 0 && (
        <div>
          <SectionHeader
            as="h3"
            title={date === today ? "Today's changes" : 'Changes'}
            count={changes.length}
          />
          <ul className="mt-1 space-y-2">
            {changes.map((o) => {
              const change = o.change
              if (!change) return null
              return (
                <li key={o.key} className="text-sm">
                  <span className="font-semibold">{o.course?.code ?? o.title}</span>{' '}
                  <span className={changeToneClass[changeTone(change)]}>{changeLabel(change)}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div>
        <SectionHeader as="h3" title="Next exam" />
        {upcoming === undefined ? (
          <p className="text-sm text-faint">Loading…</p>
        ) : nextExam ? (
          <p className="text-sm">
            <span className="font-semibold">
              {nextExam.course ? `${nextExam.title} · ${nextExam.course.code}` : nextExam.title}
            </span>
            <span className="block text-muted-foreground tabular-nums">
              {formatDayShort(nextExam.date)}
              {nextExam.start !== null && `, ${formatClock(nextExam.start)}`} ·{' '}
              {countdown(today, nextExam.date)}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">None in the next two weeks.</p>
        )}
      </div>

      <div>
        <SectionHeader
          as="h3"
          title="Due this week"
          count={due.length > 0 ? due.length : undefined}
        />
        {upcoming === undefined ? (
          <p className="text-sm text-faint">Loading…</p>
        ) : due.length > 0 ? (
          <ul className="mt-1 space-y-2">
            {due.map((o) => (
              <li key={o.key} className="text-sm">
                <span className="font-semibold">{o.title}</span>
                <span className="block text-muted-foreground tabular-nums">
                  {o.course && `${o.course.code} · `}
                  {countdown(today, o.date)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing due in the next 7 days.</p>
        )}
      </div>
    </aside>
  )
}

function countdown(today: string, date: string) {
  const days = daysBetween(today, date)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `in ${String(days)} days`
}
