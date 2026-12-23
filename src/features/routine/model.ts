import { Constants, type Enums } from '@/lib/database.types'
import type { ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'
import { addDays, startOfWeek, toMinutes } from '@/lib/time'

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

/**
 * The first date a class runs, matching routine_runs_on() in the database: weeks count from
 * the one holding `from`, and the class runs in week `offset` of every `repeat`.
 */
export function firstClassDate(
  from: string,
  weekday: number,
  weekStart: number,
  repeat: number,
  offset: number,
) {
  const week = addDays(startOfWeek(from, weekStart), 7 * offset)
  const day = addDays(week, (weekday - weekStart + 7) % 7)
  return day < from ? addDays(day, 7 * repeat) : day
}

/** AUST runs Sunday to Thursday; used until a classroom's routine says otherwise. */
const DEFAULT_WORKING_DAYS = [0, 1, 2, 3, 4]

/** Weekdays that have classes on the routine. */
export function workingDaysOf(slots: ScheduleSlot[]) {
  return new Set(slots.length > 0 ? slots.map((s) => s.weekday) : DEFAULT_WORKING_DAYS)
}

/** Where the week view's time lines start counting: the routine's earliest class, else 8 AM. */
export function periodAnchorOf(slots: ScheduleSlot[]) {
  return slots.length > 0 ? Math.min(...slots.map((s) => toMinutes(s.start_time))) : 8 * 60
}
