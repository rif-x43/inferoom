import { Constants, type Enums } from '@/lib/database.types'
import { toMinutes } from '@/lib/time'
import type { Schedule, ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'

export type CourseColor = Enums<'course_color'>
export const courseColors = Constants.public.Enums.course_color

/** Literal class names so Tailwind keeps them. Tuned for the dark surfaces. */
export const courseColorClasses: Record<CourseColor, { block: string; dot: string }> = {
  indigo: { block: 'border-indigo-400/40 bg-indigo-500/15 text-indigo-100', dot: 'bg-indigo-400' },
  violet: { block: 'border-violet-400/40 bg-violet-500/15 text-violet-100', dot: 'bg-violet-400' },
  fuchsia: {
    block: 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-100',
    dot: 'bg-fuchsia-400',
  },
  rose: { block: 'border-rose-400/40 bg-rose-500/15 text-rose-100', dot: 'bg-rose-400' },
  orange: { block: 'border-orange-400/40 bg-orange-500/15 text-orange-100', dot: 'bg-orange-400' },
  amber: { block: 'border-amber-400/40 bg-amber-500/15 text-amber-100', dot: 'bg-amber-400' },
  lime: { block: 'border-lime-400/40 bg-lime-500/15 text-lime-100', dot: 'bg-lime-400' },
  emerald: {
    block: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100',
    dot: 'bg-emerald-400',
  },
  teal: { block: 'border-teal-400/40 bg-teal-500/15 text-teal-100', dot: 'bg-teal-400' },
  sky: { block: 'border-sky-400/40 bg-sky-500/15 text-sky-100', dot: 'bg-sky-400' },
}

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
