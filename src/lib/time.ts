// Wall-clock helpers. Routine times are local to the classroom's time zone, so they are
// handled as minutes since midnight and never converted through the device's zone.

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

/** 0 = Sunday ... 6 = Saturday, starting from the classroom's first day of the week. */
export function orderedWeekdays(weekStart: number) {
  return Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7)
}

/** '08:30:00' or '08:30' -> 510 */
export function toMinutes(time: string) {
  const [h = '0', m = '0'] = time.split(':')
  return Number(h) * 60 + Number(m)
}

/** 510 -> '08:30' (for <input type="time"> and the database) */
export function toTimeValue(minutes: number) {
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** 510 -> '8:30 AM' */
export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  const suffix = h < 12 ? 'AM' : 'PM'
  return `${String(h % 12 || 12)}:${String(m).padStart(2, '0')} ${suffix}`
}

export function formatTimeRange(start: string, end: string) {
  return `${formatMinutes(toMinutes(start))} – ${formatMinutes(toMinutes(end))}`
}

/** Today's date ('YYYY-MM-DD'), weekday and minutes since midnight in a time zone, not the device's. */
export function zonedToday(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00'
  const date = `${part('year')}-${part('month')}-${part('day')}`
  return {
    date,
    weekday: new Date(`${date}T00:00:00Z`).getUTCDay(),
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
  }
}

/** 75 -> '1h 15m', 45 -> '45 min', 120 -> '2h' */
export function formatDuration(minutes: number) {
  if (minutes < 60) return `${String(minutes)} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${String(h)}h ${String(m)}m` : `${String(h)}h`
}

/** '2027-01-03' + 120 days -> '2027-05-03' (calendar dates, no time zone involved) */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** '2027-01-03' -> '3 Jan 2027' */
export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

/** 570 -> '9:30' (compact, for tight spaces where AM/PM is obvious from the grid) */
export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60) % 24
  return `${String(h % 12 || 12)}:${String(minutes % 60).padStart(2, '0')}`
}

/** 13 -> '1 PM' */
export function formatHour(hour: number) {
  return `${String(hour % 12 || 12)} ${hour % 24 < 12 ? 'AM' : 'PM'}`
}
