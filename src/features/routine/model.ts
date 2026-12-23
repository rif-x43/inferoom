import { Constants, type Enums } from '@/lib/database.types'
import type { Occurrence } from '@/features/calendar/model'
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

type CourseClasses = {
  /** Tinted block with a border: cards and the day list. */
  block: string
  rule: string
  dot: string
}

/** Literal class names so Tailwind keeps them. */
const slotClasses: Record<CourseSlot, CourseClasses> = {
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
) as Record<CourseColor, CourseClasses>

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

/**
 * What a member can be in: lab groups stand in for the section they split (A1 and A2,
 * not A); a section without lab groups is itself a choice.
 */
export function leafSections(sections: ScheduleSection[]) {
  return sortSections(sections).filter((s) => !sections.some((c) => c.parent_id === s.id))
}

/**
 * Sections whose classes a set of picks sees: each pick plus the section it belongs to.
 * Whole-batch classes (no section) are always seen.
 */
export function visibleSections(sections: ScheduleSection[], picked: readonly string[]) {
  const visible = new Set(picked)
  for (const id of picked) {
    const parent = sections.find((s) => s.id === id)?.parent_id
    if (parent) visible.add(parent)
  }
  return visible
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

const GROUP_CLASSES = ['', 'tone-g2', 'tone-g3', 'tone-g4', 'tone-g5', 'tone-g6'] as const
const SHADE_CLASSES = ['', 'tone-s1', 'tone-s2', 'tone-s3'] as const

/** A group a class shows for: picks its hue, and names it when many groups show. */
export type Tone = {
  /** Index into the group hues (index.css --group-N-h). */
  group: number
  /** The group's name, when enough groups show that colour alone is a lot to read. */
  label: string | null
}

/**
 * The tone classes for a block, swatch or marker: 'tone-live tone-g3 tone-s2'.
 * `shade` tells courses apart inside one group.
 */
export function toneClasses(kind: 'live' | 'past' | 'mark', tone: Tone, shade = 1) {
  return [
    `tone-${kind}`,
    GROUP_CLASSES[tone.group % GROUP_CLASSES.length],
    SHADE_CLASSES[shade % SHADE_CLASSES.length],
  ]
    .filter(Boolean)
    .join(' ')
}

/** A stable shade per course, so a course looks the same every day and in every view. */
export function courseShade(code: string | undefined) {
  if (!code) return 1
  let hash = 0
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % SHADE_CLASSES.length
}

/** Each group's hue is its place in the section list, so A1 is the same colour everywhere. */
export function groupIndex(sections: ScheduleSection[], id: string) {
  return Math.max(
    0,
    leafSections(sections).findIndex((s) => s.id === id),
  )
}

/**
 * The shown groups each class is for, in section order. One group (or none): every class
 * is its. Several: each group that attends it, so a shared class (or a whole-batch one)
 * shows once per group, in that group's own colour. From three groups on, tones carry
 * the group's name.
 */
export function routineTones(
  sections: ScheduleSection[],
  picked: readonly string[],
): (o: Pick<Occurrence, 'sectionId'>) => Tone[] {
  if (picked.length <= 1) {
    const only: Tone[] = [{ group: picked[0] ? groupIndex(sections, picked[0]) : 0, label: null }]
    return () => only
  }
  const shown = leafSections(sections)
    .filter((s) => picked.includes(s.id))
    .map((s) => ({
      tone: { group: groupIndex(sections, s.id), label: picked.length > 2 ? s.name : null },
      sees: visibleSections(sections, [s.id]),
    }))
  return ({ sectionId }) =>
    shown.filter((g) => sectionId === null || g.sees.has(sectionId)).map((g) => g.tone)
}
