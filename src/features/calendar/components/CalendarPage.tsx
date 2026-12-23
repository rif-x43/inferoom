import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { SegmentedControl } from '@/components/SegmentedControl'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import { ClassChangeDialog } from '@/features/calendar/components/ClassChangeDialog'
import { EventDialog, type EventDraft } from '@/features/calendar/components/EventDialog'
import { MonthGrid } from '@/features/calendar/components/MonthGrid'
import { OccurrenceRow } from '@/features/calendar/components/OccurrenceRow'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import {
  byGridRank,
  byTime,
  calendarFilters,
  expandAllDay,
  keyDataLine,
  matchesFilter,
  monthGridDates,
  type CalendarFilter,
  type Occurrence,
} from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { SectionFilterSelect } from '@/features/routine/components/SectionFilterSelect'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { workingDaysOf } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'
import { addMonths, formatDayLong, formatMonth } from '@/lib/time'
import { useKeyShortcuts } from '@/lib/shortcuts'

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'exams', label: 'Exams' },
  { value: 'deadlines', label: 'Deadlines' },
  { value: 'changes', label: 'Changes' },
  { value: 'events', label: 'Events' },
] as const satisfies readonly { value: CalendarFilter; label: string }[]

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
  if (schedule.isError || mySection.isError) {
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
  const [changeDialog, setChangeDialog] = useState<{ open: boolean; o: Occurrence | null }>({
    open: false,
    o: null,
  })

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
  const inMonth = all.filter((o) => o.date.slice(0, 7) === month)
  const keyData = keyDataLine(inMonth)
  const dayItems = all.filter((o) => o.date === selected).sort(byTime)
  const mySection = schedule.sections.find((s) => s.id === mySectionId)

  const addOnSelected = () => {
    setEventDialog({ open: true, draft: { date: selected } })
  }
  const open = (o: Occurrence) => {
    if (o.kind === 'class') setChangeDialog({ open: true, o })
    else setEventDialog({ open: true, draft: { occurrence: o } })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        context={range.isPending ? '\u00a0' : keyData || 'Nothing scheduled this month yet'}
        actions={
          editable && (
            <Button className="max-md:hidden" onClick={addOnSelected}>
              <Plus />
              Add to calendar
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center">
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
          <h2 className="min-w-36 text-center text-sm font-semibold">{formatMonth(month)}</h2>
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
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={selected === now.date}
          aria-keyshortcuts="T"
          onClick={() => {
            setParam({ month: null, date: null })
          }}
        >
          Today
        </Button>
        {editable && (
          <Button
            variant="outline"
            size="icon"
            className="ml-auto md:hidden"
            aria-label="Add to calendar"
            onClick={addOnSelected}
          >
            <Plus />
          </Button>
        )}
        <div className="-mx-page w-full [scrollbar-width:none] overflow-x-auto px-page sm:mx-0 sm:w-auto sm:px-0">
          <SegmentedControl
            label="Show"
            size="sm"
            options={FILTER_OPTIONS}
            value={filter}
            onChange={(next) => {
              setParam({ show: next === 'all' ? null : next })
            }}
          />
        </div>
        {schedule.sections.length > 0 && (
          <div className="sm:ml-auto">
            <SectionFilterSelect
              sections={schedule.sections}
              mySection={mySection}
              value={section}
              onChange={setSection}
            />
          </div>
        )}
      </div>

      {range.isError ? (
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
            className="wide:sticky wide:top-6 wide:self-start"
          >
            <SectionHeader
              title={formatDayLong(selected)}
              count={dayItems.length > 0 ? dayItems.length : undefined}
              action={
                editable && (
                  <Button variant="ghost" size="sm" onClick={addOnSelected}>
                    <Plus />
                    Add
                  </Button>
                )
              }
            />
            {range.isPending ? (
              <div className="mt-2 space-y-2">
                <Skeleton className="h-row rounded-md" />
                <Skeleton className="h-row rounded-md" />
              </div>
            ) : dayItems.length > 0 ? (
              <ul className="mt-2 divide-y border-y">
                {dayItems.map((o) => (
                  <OccurrenceRow
                    key={o.key}
                    occurrence={o}
                    nowMinutes={selected === now.date ? now.minutes : null}
                    onClick={
                      editable && (o.kind !== 'class' || o.slotId)
                        ? () => {
                            open(o)
                          }
                        : undefined
                    }
                  />
                ))}
              </ul>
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
            {editable && dayItems.some((o) => o.kind === 'class') && (
              <p className="mt-3 text-xs text-faint">
                Tap a class to post a change: cancelled, a new room, or running late.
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
      <ClassChangeDialog
        classroomId={classroom.id}
        occurrence={changeDialog.o}
        open={changeDialog.open}
        onOpenChange={(o) => {
          setChangeDialog((d) => ({ ...d, open: o }))
        }}
      />
    </div>
  )
}
