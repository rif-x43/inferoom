import { Constants, type Enums } from '@/lib/database.types'
import { toMinutes } from '@/lib/time'
import type { Schedule, ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'

export type CourseColor = Enums<'course_color'>
export const courseColors = Constants.public.Enums.course_color

export type CourseSlot = 'green' | 'teal' | 'cyan' | 'blue' | 'indigo' | 'violet' | 'plum' | 'pink'

/**
 * The database enum keeps its original names; each maps onto one of the 8 palette hues
 * (docs/design.md). lime and rose are older values that share a hue with emerald and fuchsia.
 */
export const courseSlot: Record<CourseColor, CourseSlot> = {
  indigo: 'indigo',
  violet: 'violet',
  fuchsia: 'pink',
  rose: 'pink',
  orange: 'blue',
  amber: 'plum',
  lime: 'green',
  emerald: 'green',
  teal: 'teal',
  sky: 'cyan',
}

/** One enum value per hue, in palette order: what the colour picker offers. */
export const pickableCourseColors: readonly CourseColor[] = [
  'emerald',
  'teal',
  'sky',
  'orange',
  'indigo',
  'violet',
  'amber',
  'fuchsia',
]

/** Literal class names so Tailwind keeps them. */
const slotClasses: Record<CourseSlot, { block: string; rule: string; dot: string }> = {
  green: {
    block: 'border-course-green/40 bg-course-green/15 text-foreground',
    rule: 'bg-course-green',
    dot: 'bg-course-green',
  },
  teal: {
    block: 'border-course-teal/40 bg-course-teal/15 text-foreground',
    rule: 'bg-course-teal',
    dot: 'bg-course-teal',
  },
  cyan: {
    block: 'border-course-cyan/40 bg-course-cyan/15 text-foreground',
    rule: 'bg-course-cyan',
    dot: 'bg-course-cyan',
  },
  blue: {
    block: 'border-course-blue/40 bg-course-blue/15 text-foreground',
    rule: 'bg-course-blue',
    dot: 'bg-course-blue',
  },
  indigo: {
    block: 'border-course-indigo/40 bg-course-indigo/15 text-foreground',
    rule: 'bg-course-indigo',
    dot: 'bg-course-indigo',
  },
  violet: {
    block: 'border-course-violet/40 bg-course-violet/15 text-foreground',
    rule: 'bg-course-violet',
    dot: 'bg-course-violet',
  },
  plum: {
    block: 'border-course-plum/40 bg-course-plum/15 text-foreground',
    rule: 'bg-course-plum',
    dot: 'bg-course-plum',
  },
  pink: {
    block: 'border-course-pink/40 bg-course-pink/15 text-foreground',
    rule: 'bg-course-pink',
    dot: 'bg-course-pink',
  },
}

export const courseColorClasses = Object.fromEntries(
  courseColors.map((c) => [c, slotClasses[courseSlot[c]]]),
) as Record<CourseColor, { block: string; rule: string; dot: string }>

/** 'all', 'mine', or a section id. Same values calendar_range takes. */
export type SectionFilter = string

/**
 * Mirrors section_scope() + in_section_scope() in the database: someone in A1 sees
 * whole-batch, A and A1 items. null = no filter.
 */
export function sectionScope(sectionId: string | null, sections: ScheduleSection[]) {
  if (!sectionId) return []
  const section = sections.find((s) => s.id === sectionId)
  if (!section) return []
  return section.parent_id ? [section.id, section.parent_id] : [section.id]
}

export function scopeForFilter(
  filter: SectionFilter,
  mySectionId: string | null,
  sections: ScheduleSection[],
): string[] | null {
  if (filter === 'all') return null
  return sectionScope(filter === 'mine' ? mySectionId : filter, sections)
}

export function inScope(itemSectionId: string | null, scope: string[] | null) {
  return scope === null || itemSectionId === null || scope.includes(itemSectionId)
}

export function sectionLabel(section: Pick<ScheduleSection, 'name' | 'parent_id'>) {
  return section.parent_id ? `Lab group ${section.name}` : `Section ${section.name}`
}

/** Top-level sections, each followed by its lab groups, in name order. */
export function sortSections(sections: ScheduleSection[]) {
  const byName = (a: ScheduleSection, b: ScheduleSection) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  const parents = sections.filter((s) => !s.parent_id).sort(byName)
  return parents.flatMap((p) => [p, ...sections.filter((s) => s.parent_id === p.id).sort(byName)])
}

/** The semester the routine runs for: earliest start and latest end of its slots. */
export function semesterOf(slots: ScheduleSlot[]) {
  const [first, ...rest] = slots
  if (!first) return null
  let from = first.effective_from
  let to = first.effective_to
  for (const s of rest) {
    if (s.effective_from < from) from = s.effective_from
    if (s.effective_to > to) to = s.effective_to
  }
  return { from, to }
}

export type PlacedSlot = { slot: ScheduleSlot; lane: number; lanes: number }

/** Side-by-side lanes for overlapping slots in one day (parallel lab groups). */
export function placeSlots(slots: ScheduleSlot[]): PlacedSlot[] {
  const sorted = [...slots].sort(
    (a, b) =>
      toMinutes(a.start_time) - toMinutes(b.start_time) || a.end_time.localeCompare(b.end_time),
  )
  const placed: PlacedSlot[] = []
  let cluster: PlacedSlot[] = []
  let laneEnds: number[] = []
  let clusterEnd = -1

  const closeCluster = () => {
    for (const p of cluster) p.lanes = laneEnds.length
    cluster = []
    laneEnds = []
  }

  for (const slot of sorted) {
    const start = toMinutes(slot.start_time)
    const end = toMinutes(slot.end_time)
    if (start >= clusterEnd) closeCluster()
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(end)
    } else {
      laneEnds[lane] = end
    }
    const item = { slot, lane, lanes: 1 }
    cluster.push(item)
    placed.push(item)
    clusterEnd = Math.max(clusterEnd, end)
  }
  closeCluster()
  return placed
}

/** Hours the grid shows: at least 8 AM to 5 PM, widened to fit every slot. */
export function gridHours(slots: ScheduleSlot[]) {
  let first = 8
  let last = 17
  for (const s of slots) {
    first = Math.min(first, Math.floor(toMinutes(s.start_time) / 60))
    last = Math.max(last, Math.ceil(toMinutes(s.end_time) / 60))
  }
  return { first, last }
}

export function courseById(schedule: Schedule) {
  return new Map(schedule.courses.map((c) => [c.id, c]))
}

/** Sorted classes plus the shape of the day: first start, last end, longest free gap. */
export function summarizeDay(slots: ScheduleSlot[]) {
  const sorted = [...slots].sort(
    (a, b) => toMinutes(a.start_time) - toMinutes(b.start_time) || a.id.localeCompare(b.id),
  )
  const [first] = sorted
  if (!first) return { sorted, first: null, last: null, longestGap: null }

  let busyUntil = toMinutes(first.end_time)
  let longestGap: { from: number; to: number } | null = null
  for (const slot of sorted.slice(1)) {
    const start = toMinutes(slot.start_time)
    if (
      start - busyUntil >= 30 &&
      (!longestGap || start - busyUntil > longestGap.to - longestGap.from)
    ) {
      longestGap = { from: busyUntil, to: start }
    }
    busyUntil = Math.max(busyUntil, toMinutes(slot.end_time))
  }
  return { sorted, first: toMinutes(first.start_time), last: busyUntil, longestGap }
}

/**
 * Column spans for tiles laid out in order on a `cols`-wide grid, so no row ends with a
 * hole: when the next tile doesn't fit, the tile before it stretches to the row's end,
 * and so does the last tile.
 */
export function packSpans(wanted: number[], cols: number): number[] {
  const spans: number[] = []
  let used = 0
  for (const want of wanted) {
    const span = Math.min(want, cols)
    if (used + span > cols) {
      spans.push((spans.pop() ?? 0) + cols - used)
      used = 0
    }
    spans.push(span)
    used = (used + span) % cols
  }
  if (used > 0) spans.push((spans.pop() ?? 0) + cols - used)
  return spans
}
