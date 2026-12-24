import { changeTone, isStruck, type Occurrence } from '@/features/calendar/model'
import { courseColorClasses } from '@/features/routine/model'
import {
  formatDayLong,
  monthGridDates,
  orderedWeekdays,
  WEEKDAY_SHORT,
  weekdayOf,
} from '@/lib/time'
import { cn } from '@/lib/utils'

/** Phone cells fit three dots; a brighter last dot says there are more. */
const MAX_DOTS = 3

type MonthGridProps = {
  /** 'YYYY-MM' */
  month: string
  weekStart: number
  workingDays: Set<number>
  today: string
  selected: string
  /** What the grid shows, already filtered and sorted, keyed by date. */
  byDate: Map<string, Occurrence[]>
  /** Holiday dates tint whatever the filter. */
  holidays: Set<string>
  onSelect: (date: string) => void
}

/** A dot per item, in its course or status colour; the agenda below carries the detail. */
export function MonthGrid({
  month,
  weekStart,
  workingDays,
  today,
  selected,
  byDate,
  holidays,
  onSelect,
}: MonthGridProps) {
  const dates = monthGridDates(month, weekStart)

  return (
    <div>
      <div className="grid grid-cols-7 border-b" aria-hidden="true">
        {orderedWeekdays(weekStart).map((d) => (
          <div key={d} className="pb-2 text-center text-xs text-faint">
            {WEEKDAY_SHORT[d]}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7" role="radiogroup" aria-label="Day">
        {dates.map((date) => {
          const inMonth = date.slice(0, 7) === month
          const items = byDate.get(date) ?? []
          const isToday = date === today
          const active = date === selected
          const off = !workingDays.has(weekdayOf(date))
          const more = items.length > MAX_DOTS
          return (
            <button
              key={date}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${formatDayLong(date)}${items.length > 0 ? `, ${String(items.length)} ${items.length === 1 ? 'item' : 'items'}` : ''}`}
              onClick={() => {
                onSelect(date)
              }}
              className={cn(
                'relative flex min-h-16 cursor-pointer flex-col items-center gap-1 border-b px-1 py-2 transition-colors not-nth-[7n]:border-r hover:bg-hover md:min-h-20',
                // Weekend days (outside the classroom's working days) fade back, unless picked.
                off && !active && '*:opacity-60',
                holidays.has(date) && 'bg-tint-holiday',
                active && 'bg-selected hover:bg-selected',
              )}
            >
              <span
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-full text-sm tabular-nums',
                  isToday
                    ? 'bg-accent font-semibold text-accent-foreground'
                    : !inMonth
                      ? 'text-faint'
                      : off
                        ? 'text-muted-foreground'
                        : 'text-foreground',
                )}
              >
                {Number(date.slice(8))}
              </span>

              {items.length > 0 && (
                <span className="flex items-center gap-1" aria-hidden="true">
                  {items.slice(0, MAX_DOTS).map((o, i) => (
                    <span
                      key={o.key}
                      className={cn(
                        'size-dot rounded-full',
                        dotClass(o),
                        o.kind !== 'class' && isStruck(o) && 'opacity-40',
                        more && i === MAX_DOTS - 1 && 'brightness-150',
                      )}
                    />
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function dotClass(o: Occurrence) {
  if (o.kind === 'class' && o.change) {
    return changeTone(o.change) === 'cancelled' ? 'bg-status-cancelled' : 'bg-status-changed'
  }
  if (o.kind === 'exam' || o.kind === 'deadline') return 'bg-status-exam'
  if (o.kind === 'holiday' || !o.course) return 'bg-muted-foreground'
  return courseColorClasses[o.course.color].dot
}
