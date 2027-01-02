import { calendarKinds, type CalendarKindFilter } from '@/features/calendar/model'
import { readForClassroom, saveForClassroom } from '@/lib/perClassroom'

const KEY = 'inferoom:calendar-filter'

/** What the calendar shows. No groups picked: the starting ones. No kinds picked: all of them. */
export type CalendarFilter = { groups: string[]; kinds: CalendarKindFilter[] }

/** The filter last used in this classroom; its groups are dropped once the member changes group. */
export function savedCalendarFilter(classroomId: string, mine: string | null): CalendarFilter {
  const saved = readForClassroom(KEY, classroomId) as
    (Partial<CalendarFilter> & { mine?: string | null }) | undefined
  return {
    groups: saved?.mine === mine && Array.isArray(saved.groups) ? saved.groups : [],
    kinds: calendarKinds.filter((k) => Array.isArray(saved?.kinds) && saved.kinds.includes(k)),
  }
}

export function saveCalendarFilter(
  classroomId: string,
  mine: string | null,
  filter: CalendarFilter,
) {
  saveForClassroom(KEY, classroomId, { mine, ...filter })
}
