import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { SegmentedControl } from '@/components/SegmentedControl'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import type { Occurrence } from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { RoutineDay } from '@/features/routine/components/RoutineDay'
import { RoutineWeek } from '@/features/routine/components/RoutineWeek'
import { SemesterDialog } from '@/features/routine/components/SemesterDialog'
import { SlotDialog, type SlotDraft } from '@/features/routine/components/SlotDialog'
import { periodAnchorOf, semesterOf, workingDaysOf } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { addDays, formatDate, formatDateRange, startOfWeek, weekdayOf } from '@/lib/time'
import { useKeyShortcuts } from '@/lib/shortcuts'

export type RoutineViewMode = 'day' | 'week'

const VIEW_OPTIONS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
] as const

type RoutineViewProps = {
  classroomId: string
  schedule: Schedule
  filter: SectionFilter
  /** The section filter control, shown in the toolbar when the classroom has sections. */
  filterControl?: ReactNode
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
  filter,
  filterControl,
  editable,
  view,
  date: dateParam,
  onViewChange,
  onDateChange,
  onAddCourses,
}: RoutineViewProps) {
  const now = useZonedNow(schedule.timezone)
  const date = dateParam ?? now.date
  const weekStart = startOfWeek(date, schedule.week_start)
  const weekEnd = addDays(weekStart, 6)
  const week = useCalendarRange([classroomId], weekStart, weekEnd, filter)
  const upcoming = useCalendarRange(
    view === 'day' ? [classroomId] : [],
    now.date,
    addDays(now.date, 13),
    filter,
  )

  const [slotDialog, setSlotDialog] = useState<{ open: boolean; draft: SlotDraft | null }>({
    open: false,
    draft: null,
  })
  const [semesterOpen, setSemesterOpen] = useState(false)

  // Day view steps a day at a time, week view a week; T is today in both.
  const step = view === 'day' ? 1 : 7
  const goTo = (next: string) => {
    onDateChange(next === now.date ? null : next)
  }
  useKeyShortcuts({
    t: () => {
      onDateChange(null)
    },
    ArrowLeft: () => {
      goTo(addDays(date, -step))
    },
    ArrowRight: () => {
      goTo(addDays(date, step))
    },
    d: () => {
      onViewChange('day')
    },
    w: () => {
      onViewChange('week')
    },
  })
  const allSlots = schedule.routine_slots
  const semester = semesterOf(allSlots)

  if (allSlots.length === 0 && !(editable && schedule.courses.length > 0)) {
    return editable ? (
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
    )
  }

  const occurrences = week.data ?? []
  const workingDays = workingDaysOf(allSlots)
  const busyDates = new Set(occurrences.map((o) => o.date))
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter(
    (d) => workingDays.has(weekdayOf(d)) || busyDates.has(d) || d === date,
  )
  const thisWeek = startOfWeek(now.date, schedule.week_start) === weekStart
  const openSlot = (o: Occurrence) => {
    const slot = o.slotId ? allSlots.find((s) => s.id === o.slotId) : undefined
    if (editable && slot) setSlotDialog({ open: true, draft: { slot } })
    else {
      goTo(o.date)
      onViewChange('day')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label="View"
          options={VIEW_OPTIONS}
          value={view}
          onChange={onViewChange}
        />
        <div className="flex items-center">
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
        </div>
        {/* Phones: Today, filter and Add share the second row. */}
        <div className="flex w-full items-center gap-2 sm:contents">
          <Button
            variant="outline"
            size="sm"
            disabled={view === 'day' ? date === now.date : thisWeek}
            aria-keyshortcuts="T"
            onClick={() => {
              onDateChange(null)
            }}
          >
            Today
          </Button>
          <div className="ml-auto flex items-center gap-2">
            {filterControl}
            {editable && (
              <Button
                variant="outline"
                className="max-sm:w-control max-sm:px-0"
                onClick={() => {
                  setSlotDialog({
                    open: true,
                    draft: { weekday: weekdayOf(date), startMinutes: 8 * 60 },
                  })
                }}
              >
                <Plus />
                <span className="max-sm:sr-only">Add class</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {week.isPending ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading routine">
          <Skeleton className="h-control w-full max-w-md rounded-full" />
          <Skeleton className="h-96 rounded-lg" />
        </div>
      ) : week.isError ? (
        <ErrorState
          message={errorMessage(week.error)}
          onRetry={() => {
            void week.refetch()
          }}
        />
      ) : view === 'day' ? (
        <RoutineDay
          date={date}
          dates={dates}
          occurrences={occurrences}
          upcoming={upcoming.data}
          today={now}
          onSelectDate={goTo}
          onOpen={editable ? openSlot : undefined}
        />
      ) : (
        <RoutineWeek
          dates={dates}
          occurrences={occurrences}
          today={now}
          period={60}
          anchor={periodAnchorOf(allSlots)}
          onOpen={openSlot}
          onAdd={
            editable
              ? (d, startMinutes) => {
                  setSlotDialog({ open: true, draft: { weekday: weekdayOf(d), startMinutes } })
                }
              : undefined
          }
        />
      )}

      {editable && semester && (
        <p className="text-sm text-muted-foreground">
          Semester {formatDate(semester.from)} – {formatDate(semester.to)} ·{' '}
          <Button
            variant="link"
            onClick={() => {
              setSemesterOpen(true)
            }}
          >
            Edit dates
          </Button>
          {view === 'week' && ' · Tap an empty time to add a class, or a class to edit it.'}
        </p>
      )}

      <SlotDialog
        classroomId={classroomId}
        schedule={schedule}
        draft={slotDialog.draft}
        open={slotDialog.open}
        onOpenChange={(open) => {
          setSlotDialog((d) => ({ ...d, open }))
        }}
      />
      {semester && (
        <SemesterDialog
          classroomId={classroomId}
          semester={semester}
          open={semesterOpen}
          onOpenChange={setSemesterOpen}
        />
      )}
    </div>
  )
}
