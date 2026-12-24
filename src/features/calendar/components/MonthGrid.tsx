import {
  changeTone,
  isStruck,
  monthGridDates,
  monthLabel,
  type Occurrence,
} from '@/features/calendar/model'
import { courseColorClasses } from '@/features/routine/model'
import { formatDayLong, orderedWeekdays, WEEKDAY_SHORT, weekdayOf } from '@/lib/time'
import { cn } from '@/lib/utils'

const MAX_LABELS = 2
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

/** Labels on wider screens, dots on phones, where the agenda below carries the detail. */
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
          <div key={d} className="pb-2 text-center text-xs text-faint md:px-2 md:text-left">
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
          const extra = items.length - MAX_LABELS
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
                'relative flex min-h-16 cursor-pointer flex-col items-center gap-1 border-b px-1 py-2 text-left transition-colors not-nth-[7n]:border-r hover:bg-hover md:min-h-24 md:items-stretch md:px-2',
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

              {/* Phone: dots */}
              {items.length > 0 && (
                <span className="flex gap-1 md:hidden" aria-hidden="true">
                  {items.slice(0, MAX_DOTS).map((o) => (
                    <span key={o.key} className={cn('size-dot rounded-full', dotClass(o))} />
                  ))}
                </span>
              )}

              {/* Wider: up to two labels and a count */}
              <span className="hidden min-w-0 flex-col gap-1 md:flex">
                {items.slice(0, MAX_LABELS).map((o) => {
                  const { lead, tone, rest } = monthLabel(o)
                  return (
                    <span
                      key={o.key}
                      className={cn(
                        'text-xs leading-4 text-pretty',
                        o.kind !== 'class' && isStruck(o) && 'line-through decoration-1 opacity-60',
                      )}
                    >
                      <span className={cn('font-semibold', tone)}>{lead}</span>
                      {rest && <span className="text-muted-foreground"> · {rest}</span>}
                    </span>
                  )
                })}
                {extra > 0 && <span className="text-xs text-faint">+{extra} more</span>}
              </span>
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
  if (o.kind === 'exam') return 'bg-status-exam'
  if (o.kind === 'holiday' || o.kind === 'deadline' || !o.course) return 'bg-muted-foreground'
  return courseColorClasses[o.course.color].dot
}
