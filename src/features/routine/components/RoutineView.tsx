import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import { useOccurrenceDetails } from '@/features/calendar/hooks/useOccurrenceDetails'
import type { Occurrence } from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { RoutineDay } from '@/features/routine/components/RoutineDay'
import { RoutineWeek } from '@/features/routine/components/RoutineWeek'
import { ViewSwitch } from '@/features/routine/components/ViewSwitch'
import { useTurn } from '@/features/routine/hooks/useMotion'
import { periodAnchorOf, workingDaysOf, type Tone } from '@/features/routine/model'
import type { RoutineViewMode } from '@/features/routine/preferences'
import { errorMessage } from '@/lib/errors'
import { addDays, formatDateRange, startOfWeek, weekdayOf } from '@/lib/time'
import { useKeyShortcuts } from '@/lib/shortcuts'
import { cn } from '@/lib/utils'

type RoutineViewProps = {
  classroomId: string
  schedule: Schedule
  /** Sections whose classes show (whole-batch classes always do); null shows everything. */
  visibleSections: ReadonlySet<string> | null
  /** The shown groups each class is for: one colour per group. */
  toneOf: (o: Occurrence) => Tone[]
  /** One group shows: week blocks have room for the full code ('CSE 2201'). */
  fullCodes: boolean
  /** Picks whose classes show, when the classroom has sections. */
  groupPicker?: ReactNode
  /** Shown under the header: something the member still has to do. */
  notice?: ReactNode
  editable: boolean
  view: RoutineViewMode
  /** null = today. */
  date: string | null
  onViewChange: (view: RoutineViewMode) => void
  onDateChange: (date: string | null) => void
  onAddCourses: () => void
}

export function RoutineView({
  classroomId,
  schedule,
  visibleSections,
  toneOf,
  fullCodes,
  groupPicker,
  notice,
  editable,
  view,
  date: dateParam,
  onViewChange,
  onDateChange,
  onAddCourses,
}: RoutineViewProps) {
  const now = useZonedNow(schedule.timezone)
  const shows = (o: Occurrence) =>
    visibleSections === null || o.sectionId === null || visibleSections.has(o.sectionId)
  const allSlots = schedule.routine_slots
  const workingDays = workingDaysOf(allSlots)
  const works = (d: string) => workingDays.has(weekdayOf(d))
  // A day off shows only when something is on it; a holiday on one is no news, and the week
  // has no block for a deadline.
  const busy = (rows: Occurrence[] | undefined, d: string) =>
    (rows ?? []).some(
      (o) =>
        o.date === d &&
        o.kind !== 'holiday' &&
        !(view === 'week' && o.kind === 'deadline') &&
        shows(o),
    )

  // On a day off with nothing on it, the routine opens on the next working day.
  const offToday = !works(now.date)
  const thisWeek = startOfWeek(now.date, schedule.week_start)
  const todayRange = useCalendarRange(
    offToday ? [classroomId] : [],
    thisWeek,
    addDays(thisWeek, 6),
    'all',
  )
  const home =
    offToday && todayRange.data && !busy(todayRange.data, now.date)
      ? (weekAfter(now.date).find(works) ?? now.date)
      : now.date
  const asked = dateParam ?? home
  const weekStart = startOfWeek(asked, schedule.week_start)
  const weekEnd = addDays(weekStart, 6)
  // One fetch for every section; the filter only hides rows, so switching it is instant.
  const week = useCalendarRange([classroomId], weekStart, weekEnd, 'all')
  const occurrences = (week.data ?? []).filter(shows)
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter(
    (d) => works(d) || busy(week.data, d),
  )
  // A link or an arrow may name a day that isn't shown: take the next one that is.
  const date =
    week.data && !dates.includes(asked)
      ? (dates.find((d) => d > asked) ?? dates.at(-1) ?? asked)
      : asked

  // Tapping a class shows its details, in both views; editors edit from there.
  const details = useOccurrenceDetails({ classroomId, schedule, editable })

  const viewTurn = useTurn(view)

  // Day view steps a day at a time, week view a week; T is today in both.
  const goTo = (next: string) => {
    onDateChange(next === home ? null : next)
  }
  const inWeek = (d: string) => d >= weekStart && d <= weekEnd
  const step = (by: 1 | -1) => {
    if (view === 'week') {
      goTo(addDays(date, 7 * by))
      return
    }
    const ahead = weekAfter(date, by)
    goTo(ahead.find((d) => dates.includes(d) || (works(d) && !inWeek(d))) ?? addDays(date, by))
  }
  useKeyShortcuts({
    t: () => {
      onDateChange(null)
    },
    ArrowLeft: () => {
      step(-1)
    },
    ArrowRight: () => {
      step(1)
    },
    d: () => {
      onViewChange('day')
    },
    w: () => {
      onViewChange('week')
    },
  })

  if (allSlots.length === 0 && !(editable && schedule.courses.length > 0)) {
    return (
      <>
        <PageHeader title="Routine" />
        {editable ? (
          <EmptyState
            title="Set up the routine"
            message="Start with your courses: code, title and a colour. Then place each class on the week."
            action={<Button onClick={onAddCourses}>Add courses</Button>}
          />
        ) : (
          <EmptyState
            title="No routine yet"
            message="Your CR hasn't added the routine yet. It'll show up here as soon as they do."
          />
        )}
      </>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Routine" />

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous week"
          aria-keyshortcuts={view === 'week' ? 'ArrowLeft' : undefined}
          onClick={() => {
            goTo(addDays(date, -7))
          }}
        >
          <ChevronLeft />
        </Button>
        <span className="min-w-28 text-center text-sm font-semibold tabular-nums">
          {formatDateRange(weekStart, weekEnd)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next week"
          aria-keyshortcuts={view === 'week' ? 'ArrowRight' : undefined}
          onClick={() => {
            goTo(addDays(date, 7))
          }}
        >
          <ChevronRight />
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <ViewSwitch value={view} onChange={onViewChange} />
          {groupPicker}
        </div>
      </div>
      {notice}

      {week.isPending ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading routine">
          <Skeleton className="h-control w-full max-w-md rounded-full" />
          <Skeleton className="h-96 rounded-lg" />
        </div>
      ) : week.isLoadingError ? (
        <ErrorState
          message={errorMessage(week.error)}
          onRetry={() => {
            void week.refetch()
          }}
        />
      ) : (
        <div
          key={view}
          className={cn(viewTurn !== 0 && 'animate-turn')}
          style={{ '--turn-scale': '0.97' }}
        >
          {view === 'day' ? (
            <RoutineDay
              date={date}
              dates={dates}
              occurrences={occurrences}
              today={now}
              onSelectDate={goTo}
              toneOf={toneOf}
              onOpen={details.show}
            />
          ) : (
            <RoutineWeek
              dates={dates}
              occurrences={occurrences}
              today={now}
              period={schedule.routine_period}
              anchor={periodAnchorOf(allSlots)}
              toneOf={toneOf}
              fullCodes={fullCodes}
              onOpen={details.show}
              onAdd={
                editable
                  ? (d, startMinutes) => {
                      details.editSlot({ date: d, startMinutes })
                    }
                  : undefined
              }
            />
          )}
        </div>
      )}

      {editable && (
        <div className="flex justify-end">
          <Button
            variant="secondary"
            onClick={() => {
              details.editSlot({ date, startMinutes: 8 * 60 })
            }}
          >
            <Plus />
            Add class
          </Button>
        </div>
      )}

      {details.dialogs}
    </div>
  )
}

/** The seven days after a date (or before it, nearest first). */
function weekAfter(date: string, by: 1 | -1 = 1) {
  return Array.from({ length: 7 }, (_, i) => addDays(date, (i + 1) * by))
}
