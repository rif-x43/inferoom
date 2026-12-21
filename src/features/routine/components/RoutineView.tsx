import { BookOpen, CalendarClock, CalendarOff } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import type { Schedule, ScheduleSlot } from '@/features/routine/api/schedule'
import { RoutineGrid } from '@/features/routine/components/RoutineGrid'
import { SemesterDialog } from '@/features/routine/components/SemesterDialog'
import { SlotDialog, type SlotDraft } from '@/features/routine/components/SlotDialog'
import { courseById, inScope, semesterOf } from '@/features/routine/model'
import { formatDate, orderedWeekdays, WEEKDAY_LONG, WEEKDAY_SHORT, zonedToday } from '@/lib/time'
import { cn } from '@/lib/utils'

type RoutineViewProps = {
  classroomId: string
  schedule: Schedule
  /** null = every section. */
  scope: string[] | null
  editable: boolean
  onAddCourses: () => void
}

export function RoutineView({
  classroomId,
  schedule,
  scope,
  editable,
  onAddCourses,
}: RoutineViewProps) {
  const today = zonedToday(schedule.timezone).weekday
  const allSlots = schedule.routine_slots
  const slots = allSlots.filter((s) => inScope(s.section_id, scope))
  // Members don't need columns for days nobody has class (the weekend).
  const days = orderedWeekdays(schedule.week_start).filter(
    (d) => editable || allSlots.some((s) => s.weekday === d),
  )
  const [selectedDay, setSelectedDay] = useState(days.includes(today) ? today : (days[0] ?? 0))
  const [slotDialog, setSlotDialog] = useState<{ open: boolean; draft: SlotDraft | null }>({
    open: false,
    draft: null,
  })
  const [semesterOpen, setSemesterOpen] = useState(false)
  const semester = semesterOf(allSlots)
  const courses = courseById(schedule)
  const sections = new Map(schedule.sections.map((s) => [s.id, s]))

  if (allSlots.length === 0 && !(editable && schedule.courses.length > 0)) {
    return editable ? (
      <EmptyState
        icon={BookOpen}
        title="Set up the routine"
        message="Start with your courses: code, title and a colour. Then tap the grid to place each class."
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

  const gridProps = {
    slots,
    courses,
    sections,
    todayWeekday: today,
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
  const daySlots = slots.filter((s) => s.weekday === selectedDay)

  return (
    <div className="space-y-4">
      {editable && (
        <div className="flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Tap an empty time to add a class. Tap a class to edit it.</p>
          {semester && (
            <p>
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
      )}

      {/* Phone: one day at a time. */}
      <div className="space-y-3 md:hidden">
        <div
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1"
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
              {day === today && (
                <span
                  className="absolute top-1 right-1.5 size-1.5 rounded-full bg-accent"
                  aria-label="today"
                />
              )}
            </button>
          ))}
        </div>
        {daySlots.length === 0 && !editable ? (
          <EmptyState
            icon={CalendarOff}
            title={`No classes on ${WEEKDAY_LONG[selectedDay]}`}
            message="Enjoy the free day."
            className="rounded-3xl border bg-card/40 py-10"
          />
        ) : (
          <RoutineGrid {...gridProps} days={[selectedDay]} showDayHeaders={false} />
        )}
      </div>

      {/* Tablet and up: the whole week. */}
      <div className="hidden md:block">
        <RoutineGrid {...gridProps} days={days} showDayHeaders />
      </div>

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
