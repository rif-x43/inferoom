import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { DayHeading } from '@/components/DayHeading'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import { KindFilter, WhoseFilter } from '@/features/calendar/components/CalendarFilters'
import { EventDialog, type EventDraft } from '@/features/calendar/components/EventDialog'
import { MonthGrid } from '@/features/calendar/components/MonthGrid'
import { OccurrenceRow } from '@/features/calendar/components/OccurrenceRow'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import { useOccurrenceDetails } from '@/features/calendar/hooks/useOccurrenceDetails'
import {
  attachExamsToClasses,
  byGridRank,
  byTime,
  calendarFilters,
  expandAllDay,
  keyDataLine,
  labelBySection,
  matchesFilter,
  summarizeDay,
  type CalendarFilter,
  type Occurrence,
} from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { workingDaysOf } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'
import { addMonths, formatDayLong, formatMonth, monthGridDates } from '@/lib/time'
import { useKeyShortcuts } from '@/lib/shortcuts'

const isFilter = (value: string | null): value is CalendarFilter =>
  calendarFilters.some((f) => f === value)
const MONTH = /^\d{4}-\d{2}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

export function CalendarPage() {
  const classroom = useCurrentClassroom()
  const schedule = useSchedule(classroom.id)
  const mySection = useMySection(classroom.id)

  if (schedule.isPending || mySection.isPending) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading calendar">
        <PageHeader title="Calendar" />
        <Skeleton className="h-control w-72 rounded-full" />
        <Skeleton className="h-[28rem] rounded-lg" />
      </div>
    )
  }
  if (schedule.isLoadingError || mySection.isLoadingError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Calendar" />
        <ErrorState
          message={errorMessage(schedule.error ?? mySection.error)}
          onRetry={() => {
            void schedule.refetch()
            void mySection.refetch()
          }}
        />
      </div>
    )
  }
  return <CalendarScreen schedule={schedule.data} mySectionId={mySection.data} />
}

function CalendarScreen({
  schedule,
  mySectionId,
}: {
  schedule: Schedule
  mySectionId: string | null
}) {
  const classroom = useCurrentClassroom()
  const editable = canModerate(classroom.role)
  const now = useZonedNow(schedule.timezone)
  const [params, setParams] = useSearchParams()
  const [section, setSection] = useState<SectionFilter>(editable ? 'all' : 'mine')

  const monthParam = params.get('month')
  const month = monthParam && MONTH.test(monthParam) ? monthParam : now.date.slice(0, 7)
  const dateParam = params.get('date')
  const selected =
    dateParam && DATE.test(dateParam) && dateParam.slice(0, 7) === month
      ? dateParam
      : month === now.date.slice(0, 7)
        ? now.date
        : `${month}-01`
  const showParam = params.get('show')
  const filter: CalendarFilter = isFilter(showParam) ? showParam : 'all'

  const setParam = (changes: Record<string, string | null>) => {
    setParams(
      (p) => {
        for (const [key, value] of Object.entries(changes)) {
          if (value === null) p.delete(key)
          else p.set(key, value)
        }
        return p
      },
      { replace: true },
    )
  }

  useKeyShortcuts({
    t: () => {
      setParam({ month: null, date: null })
    },
    ArrowLeft: () => {
      setParam({ month: addMonths(month, -1), date: null })
    },
    ArrowRight: () => {
      setParam({ month: addMonths(month, 1), date: null })
    },
  })

  const dates = monthGridDates(month, schedule.week_start)
  const range = useCalendarRange(
    [classroom.id],
    dates[0] ?? `${month}-01`,
    dates.at(-1) ?? `${month}-28`,
    section,
  )

  const [eventDialog, setEventDialog] = useState<{ open: boolean; draft: EventDraft | null }>({
    open: false,
    draft: null,
  })
  // Tapping anything on the day opens its details; editors edit from there.
  const details = useOccurrenceDetails({ classroomId: classroom.id, schedule, editable })

  // The command palette's "New event" lands here with ?new=event; the URL is the state.
  const newFromUrl = editable && params.get('new') === 'event'

  const all = expandAllDay(range.data ?? [])
  const byDate = new Map<string, Occurrence[]>()
  const holidays = new Set<string>()
  for (const o of all) {
    if (o.kind === 'holiday' && o.change?.kind !== 'cancelled') holidays.add(o.date)
    if (!matchesFilter(o, filter)) continue
    byDate.set(o.date, [...(byDate.get(o.date) ?? []), o])
  }
  for (const list of byDate.values()) list.sort(byGridRank)
  // All sections: every row says who it's for, and a class each lab group has together
  // shows once, for the section.
  const labelled = labelBySection(
    all.filter((o) => o.date === selected),
    section === 'all' ? schedule.sections : [],
  )
  const dayItems = labelled.items.sort(byTime)
  const labelFor = (o: Occurrence) =>
    section === 'all' ? (labelled.labelFor.get(o.key) ?? null) : undefined
  // Exams and deadlines lead the day; classes follow in time order, a CT or quiz shown in
  // the class it's held in (and any other timed exam at its time); then events.
  const dueItems = dayItems.filter((o) => o.kind === 'exam' || o.kind === 'deadline')
  const { items: classItems, examFor } = attachExamsToClasses(
    dayItems.filter((o) => o.kind === 'class' || (o.kind === 'exam' && o.start !== null)),
  )
  const eventItems = dayItems.filter((o) => o.kind === 'event' || o.kind === 'holiday')
  const classCount = summarizeDay(
    dayItems.filter((o) => o.kind === 'class'),
    null,
  ).count
  const eventCount = dayItems.filter((o) => o.kind === 'event').length
  // "2 quizzes, 1 deadline, 4 classes": what matters most first.
  const dayTitle = [
    keyDataLine(
      dayItems.filter((o) => o.kind !== 'class'),
      ', ',
    ),
    eventCount > 0 && `${String(eventCount)} ${eventCount === 1 ? 'event' : 'events'}`,
    classCount > 0 && `${String(classCount)} ${classCount === 1 ? 'class' : 'classes'}`,
  ]
    .filter(Boolean)
    .join(', ')
  const mySection = schedule.sections.find((s) => s.id === mySectionId)

  const nowMinutes = selected === now.date ? now.minutes : null
  const addOnSelected = () => {
    setEventDialog({ open: true, draft: { date: selected } })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Calendar" />

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          aria-keyshortcuts="ArrowLeft"
          onClick={() => {
            setParam({ month: addMonths(month, -1), date: null })
          }}
        >
          <ChevronLeft />
        </Button>
        <h2 className="min-w-32 text-center text-sm font-semibold">{formatMonth(month)}</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next month"
          aria-keyshortcuts="ArrowRight"
          onClick={() => {
            setParam({ month: addMonths(month, 1), date: null })
          }}
        >
          <ChevronRight />
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <KindFilter
            value={filter}
            onChange={(next) => {
              setParam({ show: next === 'all' ? null : next })
            }}
          />
          {schedule.sections.length > 0 && (
            <WhoseFilter
              sections={schedule.sections}
              mySection={mySection}
              value={section}
              initial={editable ? 'all' : 'mine'}
              onChange={setSection}
            />
          )}
          {editable && (
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground"
              aria-label="Add to calendar"
              onClick={addOnSelected}
            >
              <Plus />
            </Button>
          )}
        </div>
      </div>

      {range.isLoadingError ? (
        <ErrorState
          message={errorMessage(range.error)}
          onRetry={() => {
            void range.refetch()
          }}
        />
      ) : (
        <div className="grid gap-8 wide:grid-cols-[minmax(0,1fr)_22rem] wide:gap-8">
          <div aria-busy={range.isPending}>
            <MonthGrid
              month={month}
              weekStart={schedule.week_start}
              workingDays={workingDaysOf(schedule.routine_slots)}
              today={now.date}
              selected={selected}
              byDate={byDate}
              holidays={holidays}
              onSelect={(date) => {
                setParam({
                  date: date === now.date ? null : date,
                  month: date.slice(0, 7) === now.date.slice(0, 7) ? null : date.slice(0, 7),
                })
              }}
            />
          </div>

          <section
            aria-label={formatDayLong(selected)}
            className="space-y-6 wide:sticky wide:top-6 wide:self-start"
          >
            <DayHeading
              title={dayTitle || formatDayLong(selected)}
              subtitle={dayTitle ? formatDayLong(selected) : null}
            />
            {range.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-row rounded-md" />
                <Skeleton className="h-row rounded-md" />
              </div>
            ) : dayItems.length > 0 ? (
              <>
                <DayPart title="Exams and deadlines" items={dueItems}>
                  {(o) => (
                    <OccurrenceRow
                      key={o.key}
                      occurrence={o}
                      nowMinutes={nowMinutes}
                      brief
                      withCode
                      sectionLabel={labelFor(o)}
                      onClick={() => {
                        details.show(o)
                      }}
                    />
                  )}
                </DayPart>
                <DayPart title="Classes" items={classItems} count={classCount}>
                  {(o) => (
                    <OccurrenceRow
                      key={o.key}
                      occurrence={o}
                      exam={examFor.get(o.key)}
                      nowMinutes={nowMinutes}
                      brief
                      withCode={o.kind !== 'class'}
                      sectionLabel={labelFor(o)}
                      onClick={() => {
                        details.show(o, examFor.get(o.key))
                      }}
                    />
                  )}
                </DayPart>
                <DayPart title="Events" items={eventItems}>
                  {(o) => (
                    <OccurrenceRow
                      key={o.key}
                      occurrence={o}
                      nowMinutes={nowMinutes}
                      brief
                      onClick={() => {
                        details.show(o)
                      }}
                    />
                  )}
                </DayPart>
              </>
            ) : (
              <EmptyState
                size="compact"
                title="Nothing on this day"
                message={
                  editable
                    ? 'Add an exam, a deadline or a holiday and everyone sees it.'
                    : 'No classes, exams or deadlines.'
                }
              />
            )}
            {editable && classItems.some((o) => o.kind === 'class') && (
              <p className="text-xs text-faint">
                Tap a class to see it, post a change (cancelled, a new room, running late) or edit
                it.
              </p>
            )}
          </section>
        </div>
      )}

      <EventDialog
        classroomId={classroom.id}
        schedule={schedule}
        draft={newFromUrl ? { date: selected } : eventDialog.draft}
        open={newFromUrl || eventDialog.open}
        onOpenChange={(o) => {
          if (!o && newFromUrl) setParam({ new: null })
          setEventDialog((d) => ({ ...d, open: o }))
        }}
      />
      {details.dialogs}
    </div>
  )
}

/** One part of the day's list, with its heading; nothing when it is empty. */
function DayPart({
  title,
  items,
  count = items.length,
  children,
}: {
  title: string
  items: Occurrence[]
  /** When the list holds more than it counts: classes, with exams shown at their time. */
  count?: number
  children: (o: Occurrence) => ReactNode
}) {
  if (items.length === 0) return null
  return (
    <section>
      <SectionHeader title={title} count={count > 0 ? count : undefined} />
      <ul className="mt-1 divide-y border-y">{items.map(children)}</ul>
    </section>
  )
}
