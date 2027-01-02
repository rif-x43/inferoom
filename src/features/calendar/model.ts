import type { Enums } from '@/lib/database.types'
import type { CalendarRow } from '@/features/calendar/api/calendar'
import type { CourseColor } from '@/features/routine/model'
import {
  addDays,
  daysBetween,
  formatClock,
  formatDayShort,
  formatTime,
  zonedParts,
} from '@/lib/time'

export type CalendarKind = Enums<'calendar_event_kind'>

/** What changed about one occurrence. null = runs as planned. */
export type Change =
  /** holiday: the name of the holiday that cancelled it, if that's why. */
  | { kind: 'cancelled'; holiday: string | null }
  /** The original slot of a class that moved; `date` and `start` say where to. */
  | { kind: 'moved'; date: string; start: number }
  /** The class at its new time; `date` and `start` say where it came from. */
  | { kind: 'rescheduled'; date: string; start: number }
  | { kind: 'room'; room: string; from: string }
  | { kind: 'late'; minutes: number }
  | { kind: 'tentative' }

/** One thing on one date, local to its classroom. */
export type Occurrence = {
  key: string
  source: 'routine' | 'event'
  classroomId: string
  date: string
  kind: CalendarKind
  /** Minutes since midnight as planned. null for all-day items. */
  start: number | null
  end: number | null
  /** Last local date of an all-day item that spans several days. */
  endDate: string
  title: string
  notes: string | null
  /** A class's short label: 'Extra class'. */
  label: string | null
  course: { id: string; code: string; title: string; color: CourseColor } | null
  room: string | null
  teacher: string | null
  sectionId: string | null
  sectionName: string | null
  slotId: string | null
  eventId: string | null
  change: Change | null
  /** The CR's note on the change: "Sir is at a seminar". */
  changeNote: string | null
}

function changeOf(row: CalendarRow): Change | null {
  const at = (iso: string) => zonedParts(iso, row.timezone)
  switch (row.status) {
    case 'cancelled':
      return { kind: 'cancelled', holiday: row.holiday_title }
    case 'moved': {
      if (!row.moved_to_starts_at) return { kind: 'cancelled', holiday: null }
      const to = at(row.moved_to_starts_at)
      return { kind: 'moved', date: to.date, start: to.minutes }
    }
    case 'rescheduled': {
      if (!row.moved_from_starts_at) return null
      const from = at(row.moved_from_starts_at)
      return { kind: 'rescheduled', date: from.date, start: from.minutes }
    }
    case 'tentative':
      return { kind: 'tentative' }
    case 'scheduled':
      if (row.exception_kind === 'room_changed' && row.room && row.original_room) {
        return { kind: 'room', room: row.room, from: row.original_room }
      }
      if (row.exception_kind === 'late' && row.late_minutes) {
        return { kind: 'late', minutes: row.late_minutes }
      }
      return null
  }
}

export function toOccurrence(row: CalendarRow): Occurrence {
  const start = zonedParts(row.starts_at, row.timezone)
  const end = row.ends_at ? zonedParts(row.ends_at, row.timezone) : null
  const course =
    row.course_id && row.course_code && row.course_title && row.course_color
      ? {
          id: row.course_id,
          code: row.course_code,
          title: row.course_title,
          color: row.course_color,
        }
      : null
  return {
    key: row.occurrence_key,
    source: row.item_type,
    classroomId: row.classroom_id,
    date: row.local_date,
    kind: row.kind,
    start: row.all_day ? null : start.minutes,
    // A timed item without an end, or one that runs past midnight, ends at the day's end.
    end: row.all_day
      ? null
      : end && end.date === row.local_date
        ? end.minutes
        : end
          ? 24 * 60
          : start.minutes,
    endDate: row.all_day && end ? end.date : row.local_date,
    title: row.title,
    // calendar_range returns a class's label as its notes; it has no notes of its own.
    notes: row.item_type === 'routine' ? null : row.notes,
    label: row.item_type === 'routine' ? row.notes : null,
    course,
    room: row.room,
    teacher: row.teacher,
    sectionId: row.section_id,
    sectionName: row.section_name,
    slotId: row.slot_id,
    eventId: row.event_id,
    change: changeOf(row),
    changeNote: row.exception_note,
  }
}

/** Stable reference for TanStack Query's `select`. */
export function toOccurrences(rows: CalendarRow[]) {
  return rows.map(toOccurrence)
}

/** Cancelled and moved-away items don't happen at this time. */
export function isStruck(o: Occurrence) {
  return o.change?.kind === 'cancelled' || o.change?.kind === 'moved'
}

/** A class that's off because of a holiday, not because someone cancelled it. */
export const offForHoliday = (o: Occurrence) =>
  o.change?.kind === 'cancelled' && o.change.holiday !== null

/**
 * The holiday a date falls on, on any of its days. One for a single section doesn't count
 * while others still have classes: that day isn't off.
 */
export function holidayOn(items: Occurrence[], date: string) {
  const holiday = items.find(
    (o) => o.kind === 'holiday' && !isStruck(o) && o.date <= date && date <= o.endDate,
  )
  if (!holiday?.sectionId) return holiday
  const inClass = items.some((o) => o.kind === 'class' && o.date === date && !isStruck(o))
  return inClass ? undefined : holiday
}

/** When it actually starts, after a late start. */
export function actualStart(o: Occurrence) {
  return (o.start ?? 0) + (o.change?.kind === 'late' ? o.change.minutes : 0)
}

const NOON = 12 * 60

/** When it runs: '9:00 – 10:15 AM', '11:30 AM – 12:45 PM', '9:00 AM', or 'All day'. */
export function timeSpanOf(o: Occurrence) {
  if (o.start === null) return 'All day'
  const start = actualStart(o)
  if (o.end === null || o.end === o.start) return formatTime(start)
  const sameHalf = start < NOON === o.end < NOON
  return `${sameHalf ? formatClock(start) : formatTime(start)} – ${formatTime(o.end)}`
}

/**
 * How a change reads: cancelled = red, changed = amber, neutral = a plain label (holidays).
 * Status colour is the only colour a change gets; the course keeps its own channel.
 */
export type ChangeTone = 'cancelled' | 'changed' | 'neutral'

export function changeTone(change: Change): ChangeTone {
  if (change.kind === 'cancelled') return change.holiday ? 'neutral' : 'cancelled'
  if (change.kind === 'tentative') return 'neutral'
  return 'changed'
}

/** One short line: "Cancelled", "Holiday", "Room 7B04", "+15 min late", "Moved to Tue 10:30". */
export function changeLabel(change: Change) {
  switch (change.kind) {
    case 'cancelled':
      return change.holiday ? 'Holiday' : 'Cancelled'
    case 'moved':
      return `Moved to ${formatDayShort(change.date)}, ${formatClock(change.start)}`
    case 'rescheduled':
      return `Moved from ${formatDayShort(change.date)}, ${formatClock(change.start)}`
    case 'room':
      return `Room ${change.room}`
    case 'late':
      return `+${String(change.minutes)} min late`
    case 'tentative':
      return 'Tentative'
  }
}

export const changeToneClass: Record<ChangeTone, string> = {
  cancelled: 'text-status-cancelled',
  changed: 'text-status-changed-text',
  neutral: 'text-muted-foreground',
}

export function byTime(a: Occurrence, b: Occurrence) {
  return (
    (a.start ?? -1) - (b.start ?? -1) ||
    a.title.localeCompare(b.title) ||
    a.key.localeCompare(b.key)
  )
}

/** Classes only, in time order. */
export function classesOn(occurrences: Occurrence[], date: string) {
  return occurrences.filter((o) => o.kind === 'class' && o.date === date).sort(byTime)
}

export type DaySummary = {
  count: number
  first: number | null
  last: number | null
  current: Occurrence | null
  next: Occurrence | null
}

/** The shape of a day, counting only classes that still happen. */
export function summarizeDay(classes: Occurrence[], nowMinutes: number | null): DaySummary {
  const happening = classes
    .filter((c) => !isStruck(c))
    .sort((a, b) => actualStart(a) - actualStart(b))
  const [first] = happening
  if (!first) return { count: 0, first: null, last: null, current: null, next: null }
  const last = Math.max(...happening.map((c) => c.end ?? 0))
  const now = nowMinutes ?? -1
  return {
    count: happening.length,
    first: actualStart(first),
    last,
    current:
      nowMinutes === null
        ? null
        : (happening.find((c) => actualStart(c) <= now && now < (c.end ?? 0)) ?? null),
    next: nowMinutes === null ? null : (happening.find((c) => actualStart(c) > now) ?? null),
  }
}

export type PlacedOccurrence = { item: Occurrence; lane: number; lanes: number }

/** Side-by-side lanes for overlapping timed items (parallel labs), first fit by start. */
export function placeInLanes(items: Occurrence[]): PlacedOccurrence[] {
  const sorted = items
    .filter((o) => o.start !== null)
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0) || (a.end ?? 0) - (b.end ?? 0))
  const placed: PlacedOccurrence[] = []
  let cluster: PlacedOccurrence[] = []
  let laneEnds: number[] = []
  let clusterEnd = -1
  const close = () => {
    for (const p of cluster) p.lanes = laneEnds.length
    cluster = []
    laneEnds = []
  }
  for (const item of sorted) {
    const start = item.start ?? 0
    const end = item.end ?? start
    if (start >= clusterEnd) close()
    let lane = laneEnds.findIndex((e) => e <= start)
    if (lane === -1) lane = laneEnds.push(end) - 1
    else laneEnds[lane] = end
    const p = { item, lane, lanes: 1 }
    cluster.push(p)
    placed.push(p)
    clusterEnd = Math.max(clusterEnd, end)
  }
  close()
  return placed
}

/** For tight spaces like timetable blocks: "Moved", "Makeup" (the class at its new time), "+15 min". */
export function changeShortLabel(change: Change) {
  switch (change.kind) {
    case 'moved':
      return 'Moved'
    case 'rescheduled':
      return 'Makeup'
    case 'late':
      return `+${String(change.minutes)} min`
    default:
      return changeLabel(change)
  }
}

/**
 * A CT or quiz held in its own course's class period belongs on that class, not in a
 * lane beside it. Returns the items without those exams, and each class's exam.
 */
export function attachExamsToClasses(items: Occurrence[]) {
  const examFor = new Map<string, Occurrence>()
  const attached = new Set<string>()
  for (const exam of items) {
    const { start, end, course } = exam
    if (exam.kind !== 'exam' || start === null || !course) continue
    const host = items.find(
      (c) =>
        c.kind === 'class' &&
        !isStruck(c) &&
        c.date === exam.date &&
        c.course?.id === course.id &&
        c.start !== null &&
        c.start <= start &&
        (end ?? start) <= (c.end ?? c.start),
    )
    if (host && !examFor.has(host.key)) {
      examFor.set(host.key, exam)
      attached.add(exam.key)
    }
  }
  return { items: items.filter((o) => !attached.has(o.key)), examFor }
}

/**
 * What's due on a day, by the class it belongs to: its course's class, the one running at that
 * time if there are several. Deadlines without a class that day are left out.
 */
export function attachDeadlinesToClasses(items: Occurrence[]) {
  const dueFor = new Map<string, Occurrence[]>()
  for (const due of items) {
    const { start, course } = due
    if (due.kind !== 'deadline' || !course) continue
    const classes = items.filter(
      (c) =>
        c.kind === 'class' && !isStruck(c) && c.date === due.date && c.course?.id === course.id,
    )
    const host =
      classes.find(
        (c) => start !== null && (c.start ?? 0) <= start && start <= (c.end ?? c.start ?? 0),
      ) ?? classes[0]
    if (host) dueFor.set(host.key, [...(dueFor.get(host.key) ?? []), due])
  }
  return dueFor
}

// Month -----------------------------------------------------------------------

/** All-day items that span several days appear on each of them. */
export function expandAllDay(occurrences: Occurrence[]) {
  return occurrences.flatMap((o) => {
    if (o.start !== null || o.endDate <= o.date) return [o]
    const days = daysBetween(o.date, o.endDate)
    return Array.from({ length: days + 1 }, (_, i) => {
      const date = addDays(o.date, i)
      return { ...o, key: i === 0 ? o.key : `${o.key}:${date}`, date }
    })
  })
}

export const calendarFilters = ['all', 'exams', 'deadlines', 'changes', 'events'] as const
export type CalendarFilter = (typeof calendarFilters)[number]

/** What the month grid shows: everything but classes that run as planned. */
export function matchesFilter(o: Occurrence, filter: CalendarFilter) {
  const changed =
    o.kind === 'class' &&
    o.change !== null &&
    o.change.kind !== 'tentative' &&
    // A holiday's label already says the day's classes are off.
    !(o.change.kind === 'cancelled' && o.change.holiday !== null)
  switch (filter) {
    case 'all':
      return o.kind !== 'class' || changed
    case 'exams':
      return o.kind === 'exam'
    case 'deadlines':
      return o.kind === 'deadline'
    case 'changes':
      return changed
    case 'events':
      return o.kind === 'event' || o.kind === 'holiday'
  }
}

/** Grid order: holidays, exams, changes, deadlines, events; then by time. */
const gridRank: Record<CalendarKind, number> = {
  holiday: 0,
  exam: 1,
  class: 2,
  deadline: 3,
  event: 4,
}

export function byGridRank(a: Occurrence, b: Occurrence) {
  return gridRank[a.kind] - gridRank[b.kind] || byTime(a, b)
}

/** "3 CTs · 2 quizzes · 1 online · 4 deadlines · 2 holidays" for the dates given. */
export function keyDataLine(occurrences: Occurrence[], separator = ' · ') {
  const seen = new Set<string>()
  const counts = { ct: 0, quiz: 0, online: 0, exam: 0, deadline: 0, holiday: 0 }
  for (const o of occurrences) {
    // Multi-day items were expanded; count each once.
    const id = o.eventId ?? o.key
    if (seen.has(id)) continue
    seen.add(id)
    if (o.change?.kind === 'cancelled' && o.kind !== 'class') continue
    if (o.kind === 'exam') {
      if (/^ct\b|class test/i.test(o.title)) counts.ct++
      else if (/quiz/i.test(o.title)) counts.quiz++
      else if (/^online\b/i.test(o.title)) counts.online++
      else counts.exam++
    } else if (o.kind === 'deadline') counts.deadline++
    else if (o.kind === 'holiday') counts.holiday++
  }
  const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`
  return [
    counts.ct && plural(counts.ct, 'CT', 'CTs'),
    counts.quiz && plural(counts.quiz, 'quiz', 'quizzes'),
    counts.online && plural(counts.online, 'online', 'online'),
    counts.exam && plural(counts.exam, 'exam', 'exams'),
    counts.deadline && plural(counts.deadline, 'deadline', 'deadlines'),
    counts.holiday && plural(counts.holiday, 'holiday', 'holidays'),
  ]
    .filter(Boolean)
    .join(separator)
}

type SectionRef = { id: string; name: string; parent_id: string | null }

/**
 * The all-sections view says who each item is for. A lab group's item shows the group
 * ("A1"); when every lab group of a section has the same item at the same time and place,
 * the copies become one row for the section ("A"). Section items show the section;
 * whole-batch items carry no label.
 */
export function labelBySection(items: Occurrence[], sections: SectionRef[]) {
  const byId = new Map(sections.map((s) => [s.id, s]))
  const groupsOf = (parentId: string) => sections.filter((s) => s.parent_id === parentId)
  const sameItem = (o: Occurrence) =>
    [
      o.kind,
      o.date,
      o.start,
      o.end,
      o.course?.id ?? '',
      o.title,
      o.room ?? '',
      o.change?.kind ?? '',
    ].join('|')

  // Lab-group items that look identical, keyed by item and section.
  const twins = new Map<string, Occurrence[]>()
  for (const o of items) {
    const parentId = o.sectionId ? byId.get(o.sectionId)?.parent_id : null
    if (!parentId) continue
    const key = `${sameItem(o)}|${parentId}`
    twins.set(key, [...(twins.get(key) ?? []), o])
  }

  const labelFor = new Map<string, string>()
  const merged = new Set<string>()
  for (const [key, copies] of twins) {
    const parentId = key.slice(key.lastIndexOf('|') + 1)
    const groups = groupsOf(parentId)
    const covered = new Set(copies.map((o) => o.sectionId))
    const first = copies[0]
    if (first && groups.length > 1 && groups.every((g) => covered.has(g.id))) {
      labelFor.set(first.key, byId.get(parentId)?.name ?? '')
      for (const o of copies.slice(1)) merged.add(o.key)
    }
  }
  for (const o of items) {
    if (labelFor.has(o.key) || !o.sectionId) continue
    const name = byId.get(o.sectionId)?.name
    if (name) labelFor.set(o.key, name)
  }
  return { items: items.filter((o) => !merged.has(o.key)), labelFor }
}
