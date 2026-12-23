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

/** 690 -> '11:30 AM' */
export function formatTime(minutes: number) {
  return `${formatClock(minutes)} ${Math.floor(minutes / 60) % 24 < 12 ? 'AM' : 'PM'}`
}

/** 13 -> '1 PM' */
export function formatHour(hour: number) {
  return `${String(hour % 12 || 12)} ${hour % 24 < 12 ? 'AM' : 'PM'}`
}

const zonedFormatters = new Map<string, Intl.DateTimeFormat>()

/** A timestamp's local date and minutes since midnight in a time zone. */
export function zonedParts(iso: string, timeZone: string) {
  let format = zonedFormatters.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    zonedFormatters.set(timeZone, format)
  }
  const parts = format.formatToParts(new Date(iso))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00'
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
  }
}

/** 0 = Sunday ... 6 = Saturday for a 'YYYY-MM-DD' date. */
export function weekdayOf(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay()
}

/** The first day of the week holding `date`. */
export function startOfWeek(date: string, weekStart: number) {
  return addDays(date, -((weekdayOf(date) - weekStart + 7) % 7))
}

/** '2026-12-20' -> 'Sun 20' */
export function formatDayShort(date: string) {
  return `${WEEKDAY_SHORT[weekdayOf(date)]} ${String(Number(date.slice(8, 10)))}`
}

/** '2026-12-24' -> 'December 24, Thursday' */
export function formatDayLong(date: string) {
  const month = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  )
  return `${month} ${String(Number(date.slice(8, 10)))}, ${WEEKDAY_LONG[weekdayOf(date)]}`
}

/** '8:00–3:20': a day's span, for summaries where AM/PM is clear from context. */
export function formatSpan(start: number, end: number) {
  return `${formatClock(start)}–${formatClock(end)}`
}

const monthShort = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  )

/** '2026-12-23' -> 'Wed 23 Dec' */
export function formatDayMedium(date: string) {
  return `${formatDayShort(date)} ${monthShort(date)}`
}

/** '20–26 Dec', or '28 Dec – 3 Jan' across months. */
export function formatDateRange(from: string, to: string) {
  const day = (d: string) => String(Number(d.slice(8, 10)))
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${day(from)}–${day(to)} ${monthShort(to)}`
    : `${day(from)} ${monthShort(from)} – ${day(to)} ${monthShort(to)}`
}

/** A local date and minutes in a time zone -> ISO timestamp (UTC). Handles DST offsets. */
export function zonedToIso(date: string, minutes: number, timeZone: string) {
  const wall = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000
  let guess = wall
  // Two passes settle the offset, including across a DST change.
  for (let i = 0; i < 2; i++) {
    const seen = zonedParts(new Date(guess).toISOString(), timeZone)
    const seenWall = Date.parse(`${seen.date}T00:00:00Z`) + seen.minutes * 60_000
    guess += wall - seenWall
  }
  return new Date(guess).toISOString()
}

/** '2026-12' -> 'December 2026' */
export function formatMonth(month: string) {
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`))
}

/** '2026-12' + 1 -> '2027-01' */
export function addMonths(month: string, months: number) {
  const [y = 0, m = 1] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + months, 1))
  return d.toISOString().slice(0, 7)
}
