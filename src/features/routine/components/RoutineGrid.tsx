import { Plus } from 'lucide-react'
import type { ScheduleCourse, ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'
import {
  courseColorClasses,
  gridHours,
  placeSlots,
  type PlacedSlot,
} from '@/features/routine/model'
import {
  formatClock,
  formatHour,
  formatTimeRange,
  toMinutes,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
} from '@/lib/time'
import { cn } from '@/lib/utils'

const HOUR_PX = 64

type RoutineGridProps = {
  /** Weekdays to show as columns, in display order. */
  days: number[]
  slots: ScheduleSlot[]
  courses: Map<string, ScheduleCourse>
  sections: Map<string, ScheduleSection>
  todayWeekday: number
  showDayHeaders: boolean
  /** Editors tap empty time to add and a class to edit. */
  onAdd?: (weekday: number, startMinutes: number) => void
  onEdit?: (slot: ScheduleSlot) => void
}

export function RoutineGrid({
  days,
  slots,
  courses,
  sections,
  todayWeekday,
  showDayHeaders,
  onAdd,
  onEdit,
}: RoutineGridProps) {
  const { first, last } = gridHours(slots)
  const hours = Array.from({ length: last - first }, (_, i) => first + i)
  const height = (last - first) * HOUR_PX
  const columns = { gridTemplateColumns: `repeat(${String(days.length)}, minmax(0, 1fr))` }

  return (
    <div className="rounded-3xl border bg-card p-3 sm:p-4">
      {showDayHeaders && (
        <div className="mb-2 flex pl-11">
          <div className="grid flex-1 gap-1" style={columns}>
            {days.map((day) => (
              <div
                key={day}
                className={cn(
                  'rounded-full py-1 text-center text-xs font-semibold tracking-wide text-muted-foreground uppercase',
                  day === todayWeekday && 'bg-primary/15 text-accent',
                )}
              >
                {WEEKDAY_SHORT[day]}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex">
        <div className="relative w-11 shrink-0" style={{ height }} aria-hidden>
          {hours.map((hour, i) => (
            <span
              key={hour}
              className={cn(
                'absolute right-2 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums',
                i > 0 && '-translate-y-1/2',
              )}
              style={{ top: i * HOUR_PX }}
            >
              {formatHour(hour)}
            </span>
          ))}
        </div>

        <div className="grid flex-1 gap-1" style={columns}>
          {days.map((day) => (
            <DayColumn
              key={day}
              weekday={day}
              first={first}
              height={height}
              hours={hours}
              placed={placeSlots(slots.filter((s) => s.weekday === day))}
              courses={courses}
              sections={sections}
              isToday={day === todayWeekday}
              onAdd={onAdd}
              onEdit={onEdit}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function DayColumn({
  weekday,
  first,
  height,
  hours,
  placed,
  courses,
  sections,
  isToday,
  onAdd,
  onEdit,
}: {
  weekday: number
  first: number
  height: number
  hours: number[]
  placed: PlacedSlot[]
  courses: Map<string, ScheduleCourse>
  sections: Map<string, ScheduleSection>
  isToday: boolean
  onAdd?: (weekday: number, startMinutes: number) => void
  onEdit?: (slot: ScheduleSlot) => void
}) {
  return (
    <div
      className={cn('relative rounded-xl', isToday ? 'bg-primary/[0.06]' : 'bg-background/40')}
      style={{ height }}
    >
      {hours.map((hour, i) => (
        <div
          key={hour}
          className="pointer-events-none absolute inset-x-0 border-t border-border/60"
          style={{ top: i * HOUR_PX }}
        />
      ))}

      {onAdd &&
        hours.flatMap((hour, i) =>
          [0, 30].map((minute) => (
            <button
              key={`${String(hour)}:${String(minute)}`}
              type="button"
              aria-label={`Add a class on ${WEEKDAY_LONG[weekday]} at ${formatClock(hour * 60 + minute)} ${hour < 12 ? 'AM' : 'PM'}`}
              onClick={() => {
                onAdd(weekday, hour * 60 + minute)
              }}
              className="group absolute inset-x-0 grid place-items-center rounded-lg transition-colors outline-none hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
              style={{ top: i * HOUR_PX + (minute ? HOUR_PX / 2 : 0), height: HOUR_PX / 2 }}
            >
              <Plus className="size-4 text-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
            </button>
          )),
        )}

      {placed.map(({ slot, lane, lanes }) => {
        const course = courses.get(slot.course_id)
        const section = slot.section_id ? sections.get(slot.section_id) : undefined
        const start = toMinutes(slot.start_time)
        const end = toMinutes(slot.end_time)
        const style = {
          top: ((start - first * 60) / 60) * HOUR_PX + 1,
          height: ((end - start) / 60) * HOUR_PX - 2,
          left: `calc(${String((lane / lanes) * 100)}% + 2px)`,
          width: `calc(${String(100 / lanes)}% - 4px)`,
        }
        const label = [
          course ? `${course.code} ${course.title}` : 'Class',
          section && `section ${section.name}`,
          formatTimeRange(slot.start_time, slot.end_time),
          slot.room && `room ${slot.room}`,
        ]
          .filter(Boolean)
          .join(', ')
        const body = (
          <>
            {/* Narrow lanes (parallel lab groups) stack the section under the code. */}
            <span className="flex flex-wrap items-center gap-x-1">
              <span className="truncate font-semibold">{course?.code ?? 'Class'}</span>
              {section && (
                <span className="shrink-0 rounded-full bg-background/50 px-1.5 text-[10px] font-semibold">
                  {section.name}
                </span>
              )}
            </span>
            <span className="hidden truncate @[9rem]:block">{course?.title}</span>
            <span className="block truncate tabular-nums opacity-80">
              {formatClock(start)}
              <span className="hidden @[5.5rem]:inline">–{formatClock(end)}</span>
            </span>
            {slot.room && <span className="block truncate opacity-80">{slot.room}</span>}
          </>
        )
        const className = cn(
          '@container absolute z-10 overflow-hidden rounded-lg border px-1.5 py-1 text-left text-[11px] leading-snug',
          course ? courseColorClasses[course.color].block : 'border-border bg-muted',
        )
        return onEdit ? (
          <button
            key={slot.id}
            type="button"
            title={label}
            aria-label={`Edit ${label}`}
            onClick={() => {
              onEdit(slot)
            }}
            className={cn(
              className,
              'transition-[filter] outline-none hover:brightness-125 focus-visible:ring-2 focus-visible:ring-ring',
            )}
            style={style}
          >
            {body}
          </button>
        ) : (
          <div
            key={slot.id}
            title={label}
            aria-label={label}
            role="group"
            className={className}
            style={style}
          >
            {body}
          </div>
        )
      })}
    </div>
  )
}
