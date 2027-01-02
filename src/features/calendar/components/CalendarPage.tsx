import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { DayHeading } from '@/components/DayHeading'
import { PageHeader } from '@/components/PageHeader'
import { ScrollFade } from '@/components/ScrollFade'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { DayRows } from '@/features/calendar/components/DayRows'
import { EventDialog, type EventDraft } from '@/features/calendar/components/EventDialog'
import { KindFilter } from '@/features/calendar/components/KindFilter'
import { MonthGrid } from '@/features/calendar/components/MonthGrid'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import { useOccurrenceDetails } from '@/features/calendar/hooks/useOccurrenceDetails'
import {
  byGridRank,
  calendarKinds,
  dayLine,
  expandAllDay,
  holidayOn,
  matchesKinds,
  offForHoliday,
  type Occurrence,
} from '@/features/calendar/model'
import {
  savedCalendarFilter,
  saveCalendarFilter,
  type CalendarFilter as Filter,
} from '@/features/calendar/preferences'
import type { Schedule } from '@/features/routine/api/schedule'
import { GroupPicker } from '@/features/routine/components/GroupPicker'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { useTurn } from '@/features/routine/hooks/useMotion'
import {
  leafSections,
  routineTones,
  visibleSections,
  workingDaysOf,
} from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'
import { addMonths, formatDayLong, formatMonth, monthGridDates } from '@/lib/time'
import { useKeyShortcuts } from '@/lib/shortcuts'
import { cn } from '@/lib/utils'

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
        <Skeleton className="h-9 w-56 rounded-full" />
        <Skeleton className="h-[28rem] rounded-2xl" />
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
  const mine = schedule.sections.find((s) => s.id === mySectionId)?.id ?? null

  // The filter last used here. Before that, members get their own group and editors every one.
  const [picked, setPicked] = useState<{ mine: string | null; filter: Filter } | null>(null)
  const saved = picked?.mine === mine ? picked.filter : savedCalendarFilter(classroom.id, mine)
  const normal = editable ? leafSections(schedule.sections).map((s) => s.id) : mine ? [mine] : []
  const groups = saved.groups.filter((id) => schedule.sections.some((s) => s.id === id))
  const filter: Filter = { ...saved, groups: groups.length > 0 ? groups : normal }

  const monthParam = params.get('month')
  const month = monthParam && MONTH.test(monthParam) ? monthParam : now.date.slice(0, 7)
  const dateParam = params.get('date')
  const selected =
    dateParam && DATE.test(dateParam) && dateParam.slice(0, 7) === month
      ? dateParam
      : month === now.date.slice(0, 7)
        ? now.date
        : `${month}-01`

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
  // One fetch for every section; the filter only hides items, so switching it is instant.
  const range = useCalendarRange(
    [classroom.id],
    dates[0] ?? `${month}-01`,
    dates.at(-1) ?? `${month}-28`,
    'all',
  )

  const [eventDialog, setEventDialog] = useState<{ open: boolean; draft: EventDraft | null }>({
    open: false,
    draft: null,
  })
  // Tapping anything on the day opens its details; editors edit from there.
  const details = useOccurrenceDetails({ classroomId: classroom.id, schedule, editable })

  // The command palette's "New event" lands here with ?new=event; the URL is the state.
  const newFromUrl = editable && params.get('new') === 'event'

  const visible = visibleSections(schedule.sections, filter.groups)
  const isShown = (o: Occurrence) =>
    schedule.sections.length === 0 || o.sectionId === null || visible.has(o.sectionId)
  const all = expandAllDay(range.data ?? []).filter(isShown)
  const byDate = new Map<string, Occurrence[]>()
  for (const o of all) {
    if (matchesKinds(o, filter.kinds)) {
      byDate.set(o.date, [...(byDate.get(o.date) ?? []), o])
    }
  }
  for (const list of byDate.values()) list.sort(byGridRank)

  const holiday = holidayOn(all, selected)
  const onDay = all.filter(
    // A holiday cancels the day's classes: it says so once, not on every row.
    (o) => o.date === selected && !(holiday && offForHoliday(o)),
  )
  // Every kind turned on is everything, as none is.
  const narrowed = filter.kinds.length > 0 && filter.kinds.length < calendarKinds.length
  const dayItems = narrowed ? onDay.filter((o) => matchesKinds(o, filter.kinds)) : onDay

  // Several days off in a row are a break.
  const daysOff = holidayOn((range.data ?? []).filter(isShown), selected)
  const line = dayLine(
    dayItems,
    daysOff && dayItems.some((o) => o.kind === 'holiday')
      ? daysOff.endDate > daysOff.date
        ? 'Break'
        : 'Holiday'
      : null,
  )

  const toneOf = routineTones(schedule.sections, filter.groups)
  const dayTurn = useTurn(selected)
  const addOn = (date: string) => {
    setEventDialog({ open: true, draft: { date } })
  }
  const changeFilter = (next: Filter) => {
    setPicked({ mine, filter: next })
    saveCalendarFilter(classroom.id, mine, next)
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
            value={filter.kinds}
            onChange={(kinds) => {
              changeFilter({ ...saved, kinds })
            }}
          />
          {schedule.sections.length > 0 && (
            <GroupPicker
              sections={schedule.sections}
              picked={filter.groups}
              onChange={(next) => {
                changeFilter({ ...saved, groups: next })
              }}
            />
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
        // Side by side they fill the window, and only the day's list scrolls.
        <div className="grid gap-8 wide:min-h-[calc(100dvh-11.5rem)] wide:grid-cols-[minmax(0,1fr)_22rem]">
          <div aria-busy={range.isPending} className="space-y-4">
            <MonthGrid
              month={month}
              weekStart={schedule.week_start}
              workingDays={workingDaysOf(schedule.routine_slots)}
              today={now.date}
              selected={selected}
              byDate={byDate}
              onSelect={(date) => {
                setParam({
                  date: date === now.date ? null : date,
                  month: date.slice(0, 7) === now.date.slice(0, 7) ? null : date.slice(0, 7),
                })
              }}
              onAdd={editable ? addOn : undefined}
            />
            {editable && (
              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  onClick={() => {
                    addOn(selected)
                  }}
                >
                  <Plus />
                  Add
                </Button>
              </div>
            )}
          </div>

          <div className="relative">
            <section
              key={selected}
              aria-label={formatDayLong(selected)}
              className={cn(
                'flex flex-col gap-3 wide:absolute wide:inset-0',
                dayTurn !== 0 && 'animate-turn',
              )}
              style={{ '--turn-x': `${String(dayTurn * 32)}px` }}
            >
              {range.isPending ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-48 rounded-md" />
                  <Skeleton className="h-row rounded-md" />
                  <Skeleton className="h-row rounded-md" />
                </div>
              ) : (
                <>
                  <DayHeading
                    title={
                      line ||
                      (onDay.length > dayItems.length
                        ? 'Nothing for this filter'
                        : 'Nothing on this day')
                    }
                    subtitle={formatDayLong(selected)}
                  />
                  <ScrollFade
                    fadeFrom="from-background"
                    className="max-wide:overflow-visible wide:-mr-5 wide:[scrollbar-gutter:stable]"
                  >
                    <DayRows
                      items={dayItems}
                      today={now}
                      toneOf={toneOf}
                      withNotes
                      onOpen={details.show}
                    />
                  </ScrollFade>
                  {dayItems.length === 0 && onDay.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={() => {
                        changeFilter({ ...saved, kinds: [] })
                      }}
                    >
                      Show everything
                    </Button>
                  )}
                </>
              )}
            </section>
          </div>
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
