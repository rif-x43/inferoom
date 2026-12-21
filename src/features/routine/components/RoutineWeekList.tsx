import { Plus } from 'lucide-react'
import type { ScheduleCourse, ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'
import { courseColorClasses, summarizeDay } from '@/features/routine/model'
import { formatClock, toMinutes, WEEKDAY_LONG, WEEKDAY_SHORT } from '@/lib/time'
import { cn } from '@/lib/utils'

type RoutineWeekListProps = {
  days: number[]
  slots: ScheduleSlot[]
  courses: Map<string, ScheduleCourse>
  sections: Map<string, ScheduleSection>
  todayWeekday: number
  /** Members tap a day to open it in the day view. */
  onOpenDay: (weekday: number) => void
  onAdd?: (weekday: number, startMinutes: number) => void
  onEdit?: (slot: ScheduleSlot) => void
}

/** The week at a glance on a phone: one row per day, its classes as chips in time order. */
export function RoutineWeekList({
  days,
  slots,
  courses,
  sections,
  todayWeekday,
  onOpenDay,
  onAdd,
  onEdit,
}: RoutineWeekListProps) {
  return (
    <ol className="space-y-2">
      {days.map((weekday) => {
        const day = summarizeDay(slots.filter((s) => s.weekday === weekday))
        const isToday = weekday === todayWeekday
        return (
          <li
            key={weekday}
            className={cn(
              'flex gap-3 rounded-3xl border bg-card p-3',
              isToday && 'border-primary/60 bg-primary/[0.07]',
            )}
          >
            <button
              type="button"
              onClick={() => {
                onOpenDay(weekday)
              }}
              aria-label={`Open ${WEEKDAY_LONG[weekday]}`}
              className="flex w-11 shrink-0 flex-col items-center rounded-2xl py-1 transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                className={cn(
                  'text-xs font-bold tracking-wide uppercase',
                  isToday ? 'text-accent' : 'text-muted-foreground',
                )}
              >
                {WEEKDAY_SHORT[weekday]}
              </span>
              <span
                className={cn(
                  'text-lg font-bold tabular-nums',
                  day.sorted.length === 0 && 'text-muted-foreground/50',
                )}
              >
                {day.sorted.length}
              </span>
            </button>

            <div className="flex min-w-0 flex-1 flex-wrap content-center items-center gap-1.5">
              {day.sorted.length === 0 && (
                <span className="py-1 pr-1 text-sm text-muted-foreground">Free day</span>
              )}
              {day.sorted.map((slot) => {
                const course = courses.get(slot.course_id)
                const section = slot.section_id ? sections.get(slot.section_id) : undefined
                const chip = (
                  <>
                    <span className="font-semibold">{course?.code ?? 'Class'}</span>
                    <span className="tabular-nums opacity-80">
                      {formatClock(toMinutes(slot.start_time))}
                    </span>
                    {slot.room && <span className="opacity-80">{slot.room}</span>}
                    {section && (
                      <span className="rounded-full bg-background/50 px-1 text-[10px] font-semibold">
                        {section.name}
                      </span>
                    )}
                  </>
                )
                const className = cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs',
                  course ? courseColorClasses[course.color].block : 'bg-muted',
                )
                return onEdit ? (
                  <button
                    key={slot.id}
                    type="button"
                    className={cn(
                      className,
                      'hover:brightness-125 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    )}
                    onClick={() => {
                      onEdit(slot)
                    }}
                  >
                    {chip}
                  </button>
                ) : (
                  <span key={slot.id} className={className}>
                    {chip}
                  </span>
                )
              })}
              {onAdd && (
                <button
                  type="button"
                  aria-label={`Add a class on ${WEEKDAY_LONG[weekday]}`}
                  onClick={() => {
                    onAdd(weekday, day.last ?? 8 * 60)
                  }}
                  className="inline-flex size-7 items-center justify-center rounded-full border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Plus className="size-3.5" />
                </button>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
