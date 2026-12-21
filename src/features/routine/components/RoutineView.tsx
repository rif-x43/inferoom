import { BookOpen, CalendarClock } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import { useZonedNow } from '@/hooks/useZonedNow'
import type { Schedule, ScheduleSlot } from '@/features/routine/api/schedule'
import { RoutineDayBento } from '@/features/routine/components/RoutineDayBento'
import { RoutineGrid } from '@/features/routine/components/RoutineGrid'
import { RoutineWeekList } from '@/features/routine/components/RoutineWeekList'
import { SemesterDialog } from '@/features/routine/components/SemesterDialog'
import { SlotDialog, type SlotDraft } from '@/features/routine/components/SlotDialog'
import { courseById, inScope, semesterOf } from '@/features/routine/model'
import { formatDate, orderedWeekdays, WEEKDAY_SHORT } from '@/lib/time'
import { cn } from '@/lib/utils'

export type RoutineViewMode = 'day' | 'week'

type RoutineViewProps = {
  classroomId: string
  schedule: Schedule
  /** null = every section. */
  scope: string[] | null
  editable: boolean
  view: RoutineViewMode
  onViewChange: (view: RoutineViewMode) => void
  onAddCourses: () => void
}

export function RoutineView({
  classroomId,
  schedule,
  scope,
  editable,
  view,
  onViewChange,
  onAddCourses,
}: RoutineViewProps) {
  const now = useZonedNow(schedule.timezone)
  const days = orderedWeekdays(schedule.week_start)
  const [selectedDay, setSelectedDay] = useState(now.weekday)
  const [slotDialog, setSlotDialog] = useState<{ open: boolean; draft: SlotDraft | null }>({
    open: false,
    draft: null,
  })
  const [semesterOpen, setSemesterOpen] = useState(false)

  const allSlots = schedule.routine_slots
  const slots = allSlots.filter((s) => inScope(s.section_id, scope))
  const semester = semesterOf(allSlots)
  const courses = courseById(schedule)
  const sections = new Map(schedule.sections.map((s) => [s.id, s]))

  if (allSlots.length === 0 && !(editable && schedule.courses.length > 0)) {
    return editable ? (
      <EmptyState
        icon={BookOpen}
        title="Set up the routine"
        message="Start with your courses: code, title and a colour. Then place each class on the week."
        action={
          <Button className="rounded-full" onClick={onAddCourses}>
            Add courses
          </Button>
        }
        className="rounded-3xl border border-dashed bg-card/40"
      />
    ) : (
      <EmptyState
        icon={CalendarClock}
        title="No routine yet"
        message="Your CR hasn't added the routine yet. It'll show up here as soon as they do."
        className="rounded-3xl border border-dashed bg-card/40"
      />
    )
  }

  const shared = {
    slots,
    courses,
    sections,
    onAdd: editable
      ? (weekday: number, startMinutes: number) => {
          setSlotDialog({ open: true, draft: { weekday, startMinutes } })
        }
      : undefined,
    onEdit: editable
      ? (slot: ScheduleSlot) => {
          setSlotDialog({ open: true, draft: { slot } })
        }
      : undefined,
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-muted p-1" role="tablist" aria-label="View">
          {(['day', 'week'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={view === mode}
              onClick={() => {
                onViewChange(mode)
              }}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                view === mode
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {mode === 'day' ? 'Day' : 'Week'}
            </button>
          ))}
        </div>
        {editable && semester && (
          <p className="text-sm text-muted-foreground">
            Semester {formatDate(semester.from)} – {formatDate(semester.to)} ·{' '}
            <button
              type="button"
              className="font-medium text-accent underline-offset-4 hover:underline"
              onClick={() => {
                setSemesterOpen(true)
              }}
            >
              Edit dates
            </button>
          </p>
        )}
      </div>

      {view === 'day' ? (
        <>
          <div
            className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
            role="tablist"
            aria-label="Day"
          >
            {days.map((day) => (
              <button
                key={day}
                type="button"
                role="tab"
                aria-selected={day === selectedDay}
                onClick={() => {
                  setSelectedDay(day)
                }}
                className={cn(
                  'relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors',
                  day === selectedDay
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-surface-raised',
                )}
              >
                {WEEKDAY_SHORT[day]}
                {day === now.weekday && (
                  <span
                    className="absolute top-1 right-1.5 size-1.5 rounded-full bg-accent"
                    aria-label="today"
                  />
                )}
              </button>
            ))}
          </div>
          <RoutineDayBento
            {...shared}
            weekday={selectedDay}
            nowMinutes={selectedDay === now.weekday ? now.minutes : null}
          />
        </>
      ) : (
        <>
          {/* Phone: rows of chips. Tablet and up: the time grid. */}
          <div className="md:hidden">
            <RoutineWeekList
              {...shared}
              days={days}
              todayWeekday={now.weekday}
              onOpenDay={(day) => {
                setSelectedDay(day)
                onViewChange('day')
              }}
            />
          </div>
          <div className="hidden md:block">
            {editable && (
              <p className="mb-3 text-sm text-muted-foreground">
                Tap an empty time to add a class. Tap a class to edit it.
              </p>
            )}
            <RoutineGrid {...shared} days={days} todayWeekday={now.weekday} />
          </div>
        </>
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
