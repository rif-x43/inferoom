import { formatDayLong, WEEKDAY_SHORT, weekdayOf } from '@/lib/time'
import { cn } from '@/lib/utils'

/**
 * 'Thu' over a date circle, the routine's day heading. The marked day (today in the
 * week, the chosen day in the day view) gets the filled circle; today is always indigo.
 */
export function DayLabel({
  date,
  isToday,
  marked,
}: {
  date: string
  isToday: boolean
  marked: boolean
}) {
  return (
    <>
      <span
        className={cn(
          'block text-xs',
          isToday || marked ? 'font-semibold text-accent' : 'text-muted-foreground',
        )}
      >
        {WEEKDAY_SHORT[weekdayOf(date)]}
      </span>
      <span
        className={cn(
          'mx-auto grid size-8 place-items-center rounded-full text-base font-semibold tabular-nums',
          marked && 'bg-accent text-accent-foreground',
        )}
        aria-label={formatDayLong(date)}
      >
        {Number(date.slice(8, 10))}
      </span>
    </>
  )
}
