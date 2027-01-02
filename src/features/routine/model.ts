import { Constants, type Enums } from '@/lib/database.types'
import type { Occurrence } from '@/features/calendar/model'
import type { Schedule, ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'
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

/** Turns a group on or off; the last one on stays on. */
export function togglePick(picked: readonly string[], id: string) {
  if (!picked.includes(id)) return [...picked, id]
  return picked.length > 1 ? picked.filter((p) => p !== id) : [...picked]
}

/** A class on one date only (Repeats: None), stored as a slot that starts and ends that day. */
export const isSingleClass = (s: Pick<ScheduleSlot, 'effective_from' | 'effective_to'>) =>
  s.effective_from === s.effective_to

/** The classes that repeat: what the week, its hours and the semester are read from. */
export const repeatingSlots = (slots: ScheduleSlot[]) => slots.filter((s) => !isSingleClass(s))

/** The semester the routine runs for: earliest start and latest end of its repeating classes. */
export function semesterOf(all: ScheduleSlot[]) {
  const slots = repeatingSlots(all)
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
export function workingDaysOf(all: ScheduleSlot[]) {
  const slots = repeatingSlots(all)
  return new Set(slots.length > 0 ? slots.map((s) => s.weekday) : DEFAULT_WORKING_DAYS)
}

/** Where the week view's time lines start counting: the routine's earliest class, else 8 AM. */
export function periodAnchorOf(all: ScheduleSlot[]) {
  const slots = repeatingSlots(all)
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

const sectionOf = (s: ScheduleSection) => s.parent_id ?? s.id

/** The picked groups (or sections without groups), in section order. */
function pickedLeaves(sections: ScheduleSection[], picked: readonly string[]) {
  return leafSections(sections).filter((s) => picked.includes(s.id))
}

/** Whether the picks span more than one section: then colour follows the section. */
function spansSections(leaves: ScheduleSection[]) {
  return new Set(leaves.map(sectionOf)).size > 1
}

/** A section's hue is its first group's, so A matches A1 and B matches B1. */
function sectionHue(sections: ScheduleSection[], sectionId: string) {
  const first = leafSections(sections).find((s) => sectionOf(s) === sectionId)
  return first ? groupIndex(sections, first.id) : 0
}

/** The hue a group shows in for these picks: its own, or its section's when picks span sections. */
export function legendHue(sections: ScheduleSection[], picked: readonly string[], id: string) {
  const group = sections.find((s) => s.id === id)
  if (!group || !spansSections(pickedLeaves(sections, picked))) return groupIndex(sections, id)
  return sectionHue(sections, sectionOf(group))
}

/**
 * The colours each class shows in, one block per entry.
 * - One group (or none): every class in its hue.
 * - Several groups of one section: each group in its own hue; a class they share shows
 *   once per group, side by side.
 * - Groups from several sections: groups merge into their section, in the section's hue;
 *   a class shows once per section. A class only one of a section's shown groups attends
 *   names that group.
 */
export function routineTones(
  sections: ScheduleSection[],
  picked: readonly string[],
): (o: Pick<Occurrence, 'sectionId'>) => Tone[] {
  const leaves = pickedLeaves(sections, picked)
  const [single] = leaves
  if (leaves.length <= 1) {
    const only: Tone[] = [{ group: single ? groupIndex(sections, single.id) : 0, label: null }]
    return () => only
  }
  const sees = (o: Pick<Occurrence, 'sectionId'>, visible: ReadonlySet<string>) =>
    o.sectionId === null || visible.has(o.sectionId)

  if (!spansSections(leaves)) {
    const groups = leaves.map((s) => ({
      tone: { group: groupIndex(sections, s.id), label: leaves.length > 2 ? s.name : null },
      visible: visibleSections(sections, [s.id]),
    }))
    return (o) => groups.filter((g) => sees(o, g.visible)).map((g) => g.tone)
  }

  const bySection = [...new Set(leaves.map(sectionOf))].map((id) => {
    const groups = leaves.filter((s) => sectionOf(s) === id)
    return {
      group: sectionHue(sections, id),
      groups,
      visible: visibleSections(
        sections,
        groups.map((g) => g.id),
      ),
    }
  })
  return (o) =>
    bySection
      .filter((sec) => sees(o, sec.visible))
      .map((sec) => ({
        group: sec.group,
        label:
          sec.groups.length > 1
            ? (sec.groups.find((g) => g.id === o.sectionId)?.name ?? null)
            : null,
      }))
}

/** A teacher field may list several people separated by commas: one name each. */
export function teacherNames(teacher: string) {
  return teacher
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
}

/**
 * Who teaches a course to a section on a date, from its routine classes: a class can name its own
 * teacher in place of the course's usual one. Without a section, everyone who teaches it.
 */
export function courseTeachers(
  schedule: Pick<Schedule, 'courses' | 'sections' | 'routine_slots'>,
  courseId: string,
  sectionId: string | null,
  date: string,
) {
  const usual = schedule.courses.find((c) => c.id === courseId)?.teacher ?? null
  const parentOf = (id: string | null) => schedule.sections.find((s) => s.id === id)?.parent_id
  const names = schedule.routine_slots
    .filter(
      (s) =>
        s.course_id === courseId &&
        s.effective_from <= date &&
        date <= s.effective_to &&
        (sectionId === null ||
          s.section_id === null ||
          s.section_id === sectionId ||
          s.section_id === parentOf(sectionId) ||
          parentOf(s.section_id) === sectionId),
    )
    .flatMap((s) => teacherNames(s.teacher ?? usual ?? ''))
  return [...new Set(names)].join(', ') || usual
}

/** An exam only knows its course's usual teacher; its section's own classes know better. */
export function withExamTeacher(o: Occurrence, schedule: Schedule): Occurrence {
  if (o.kind !== 'exam' || !o.course) return o
  return { ...o, teacher: courseTeachers(schedule, o.course.id, o.sectionId, o.date) }
}
