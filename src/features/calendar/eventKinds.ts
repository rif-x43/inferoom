import type { EventInput } from '@/features/calendar/api/calendar'

export type Kind = EventInput['kind']

export const KINDS = [
  { value: 'exam', label: 'Exam' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'event', label: 'Event' },
  { value: 'holiday', label: 'Holiday or break' },
] as const satisfies readonly { value: Kind; label: string }[]

/** What a new event starts with; only the date is a must. Times are 'HH:MM'. */
export type NewEvent = {
  date: string
  kind?: Kind
  start?: string
  end?: string
  courseId?: string
  sectionId?: string | null
  room?: string
}
