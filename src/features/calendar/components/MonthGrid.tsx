import { useRef, type MouseEvent } from 'react'
import { changeTone, isStruck, type Occurrence } from '@/features/calendar/model'
import { useTurn } from '@/features/routine/hooks/useMotion'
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
/** Two taps on a day within this long open it for adding. */
const DOUBLE_TAP = 350

type MonthGridProps = {
  /** 'YYYY-MM' */
  month: string
  weekStart: number
  workingDays: Set<number>
  today: string
  selected: string
  /** What the grid shows, already filtered and sorted, keyed by date. */
  byDate: Map<string, Occurrence[]>
  onSelect: (date: string) => void
  /** Double-clicking or double-tapping a day; editors only. */
  onAdd?: (date: string) => void
}

/** A dot per item, in its course or status colour; the agenda below carries the detail. */
export function MonthGrid({
  month,
  weekStart,
  workingDays,
  today,
  selected,
  byDate,
  onSelect,
  onAdd,
}: MonthGridProps) {
  const dates = monthGridDates(month, weekStart)
  const turn = useTurn(month)
  // Counted here rather than with dblclick, which phones don't all send.
  const lastTap = useRef({ date: '', month: '', time: 0 })
  const tap = (e: MouseEvent, date: string) => {
    const last = lastTap.current
    // The first tap on a day outside the month turns the page, so the second lands elsewhere.
    const same = date === last.date || month !== last.month
    const twice = same && e.detail > 0 && e.timeStamp - last.time < DOUBLE_TAP
    lastTap.current = { date: twice ? '' : date, month, time: twice ? 0 : e.timeStamp }
    // detail is 0 from the keyboard and screen readers, where a repeat is no double tap.
    if (twice && onAdd) onAdd(last.date)
    else onSelect(date)
  }

  return (
    <div
      key={month}
      className={cn(turn !== 0 && 'animate-turn')}
      style={{ '--turn-x': `${String(turn * 32)}px` }}
    >
      <div className="grid grid-cols-7" aria-hidden="true">
        {orderedWeekdays(weekStart).map((d) => (
          <div key={d} className="pb-2 text-center text-xs text-faint">
            {WEEKDAY_SHORT[d]}
          </div>
        ))}
      </div>
      <div className="relative">
        <Lines rows={dates.length / 7} around={dates.indexOf(selected)} />
        <div className="grid grid-cols-7" role="radiogroup" aria-label="Day">
          {dates.map((date) => {
            const inMonth = date.slice(0, 7) === month
            const items = byDate.get(date) ?? []
            const isToday = date === today
            const active = date === selected
            // Weekend days (outside the classroom's working days) fade back, unless picked.
            const off = !workingDays.has(weekdayOf(date))
            const faded = off && !active && !isToday && 'opacity-60'
            const more = items.length > MAX_DOTS
            return (
              <button
                key={date}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`${formatDayLong(date)}${items.length > 0 ? `, ${String(items.length)} ${items.length === 1 ? 'item' : 'items'}` : ''}`}
                onClick={(e) => {
                  tap(e, date)
                }}
                className={cn(
                  // Beside the day's list, six weeks fit the window's height.
                  'relative isolate flex min-h-16 cursor-pointer touch-manipulation flex-col items-center gap-1 px-1 py-2 transition-colors hover:bg-hover md:min-h-21 wide:min-h-[clamp(3.25rem,calc((100dvh-16.5rem)/6),5.25rem)]',
                  // The selected day's fill fades out on one day and in on the other.
                  'before:absolute before:inset-0 before:-z-10 before:bg-selected before:transition-[opacity,scale] before:duration-300',
                  active ? 'hover:bg-transparent' : 'before:scale-80 before:opacity-0',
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
                    faded,
                  )}
                >
                  {Number(date.slice(8))}
                </span>

                {items.length > 0 && (
                  <span
                    className={cn('flex items-center gap-1', date < today ? 'opacity-40' : faded)}
                    aria-hidden="true"
                  >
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
    </div>
  )
}

function dotClass(o: Occurrence) {
  if (o.kind === 'class' && o.change) {
    return changeTone(o.change) === 'cancelled' ? 'bg-status-cancelled' : 'bg-status-changed'
  }
  if (o.kind === 'exam' || o.kind === 'deadline') return 'bg-status-exam'
  if (o.kind === 'holiday') return 'bg-foreground'
  if (!o.course) return 'bg-muted-foreground'
  return courseColorClasses[o.course.color].dot
}

/** The month's faint lines: clearest around one cell, fading out from it and following it. */
function Lines({ rows, around }: { rows: number; around: number }) {
  const line =
    'transparent calc(100% - 1px), color-mix(in oklab, var(--foreground) 6%, transparent) 0'
  const x = ((around % 7) + 0.5) / 7
  const y = (Math.floor(around / 7) + 0.5) / rows
  return (
    <span
      className="pointer-events-none absolute inset-0 border-t border-foreground/5 transition-[mask-position] duration-500 ease-morph"
      style={{
        backgroundImage: `linear-gradient(to right, ${line}), linear-gradient(to bottom, ${line})`,
        backgroundSize: `calc(100% / 7) 100%, 100% calc(100% / ${String(rows)})`,
        // No line after the last day of the week.
        clipPath: 'inset(0 1px 0 0)',
        // Twice the month's size, so its centre can sit on any cell.
        maskImage: 'radial-gradient(42% 42%, black 10%, transparent)',
        maskSize: '200% 200%',
        maskPosition: `${String((1 - x) * 100)}% ${String((1 - y) * 100)}%`,
      }}
      aria-hidden="true"
    />
  )
}
