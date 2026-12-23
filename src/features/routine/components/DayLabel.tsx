import { formatDayLong, WEEKDAY_SHORT, weekdayOf } from '@/lib/time'
import { cn } from '@/lib/utils'

/**
 * 'Thu' over '24', the routine's day heading. Today is indigo; days already over step
 * back to muted, like their classes.
 */
export function DayLabel({ date, today }: { date: string; today: string }) {
  const isToday = date === today
  const past = date < today
  return (
    <>
      <span
        className={cn(
          'block text-xs',
          isToday ? 'font-semibold text-accent' : past ? 'text-faint' : 'text-muted-foreground',
        )}
      >
        {WEEKDAY_SHORT[weekdayOf(date)]}
      </span>
      <span
        className={cn(
          'block text-base font-semibold tabular-nums',
          isToday ? 'text-accent' : past && 'text-muted-foreground',
        )}
        aria-label={formatDayLong(date)}
      >
        {Number(date.slice(8, 10))}
      </span>
    </>
  )
}
