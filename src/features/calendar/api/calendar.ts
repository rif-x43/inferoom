import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'
import { zonedParts } from '@/lib/time'

type RawRow = Database['public']['Functions']['calendar_range']['Returns'][number]

/** Always set by calendar_range. Everything else depends on the row's kind. */
type RequiredColumn =
  | 'occurrence_key'
  | 'item_type'
  | 'classroom_id'
  | 'timezone'
  | 'local_date'
  | 'kind'
  | 'status'
  | 'title'
  | 'starts_at'
  | 'all_day'

/** Generated types mark every returned column non-null; most are null for some rows. */
export type CalendarRow = Pick<RawRow, RequiredColumn> & {
  [K in Exclude<keyof RawRow, RequiredColumn>]: RawRow[K] | null
}

/** 'mine', 'all' or a section id. */
export type SectionFilter = string

export async function fetchCalendarRange(
  classroomIds: readonly string[],
  from: string,
  to: string,
  filter: SectionFilter,
): Promise<CalendarRow[]> {
  const { data, error } = await supabase.rpc('calendar_range', {
    p_classroom_ids: [...classroomIds],
    p_from: from,
    p_to: to,
    p_section_filter: filter,
  })
  if (error) throw error
  return data
}

// Events ----------------------------------------------------------------------

export type EventInput = {
  kind: Exclude<Database['public']['Enums']['calendar_event_kind'], 'class'>
  title: string
  notes: string | null
  course_id: string | null
  section_id: string | null
  starts_at: string
  ends_at: string | null
  all_day: boolean
  location: string | null
}

export async function createEvent(classroomId: string, input: EventInput) {
  const { error } = await supabase
    .from('calendar_events')
    .insert({ classroom_id: classroomId, ...input })
  if (error) throw error
}

export async function updateEvent(id: string, input: EventInput) {
  const { data, error } = await supabase
    .from('calendar_events')
    .update(input)
    .eq('id', id)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can edit events.')
}

export async function deleteEvent(id: string) {
  const { data, error } = await supabase.from('calendar_events').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can delete events.')
}

// Breaks ----------------------------------------------------------------------

/** Days in a row without classes for the whole batch: a PL, an exam week, the semester break. */
export type Break = { id: string; title: string; notes: string | null; from: string; to: string }

/** Stored as holidays; a single day off is just a holiday and stays in the calendar. */
export async function fetchBreaks(classroomId: string, timezone: string): Promise<Break[]> {
  const { data, error } = await supabase
    .from('calendar_events')
    .select('id, title, notes, starts_at, ends_at')
    .eq('classroom_id', classroomId)
    .eq('kind', 'holiday')
    .eq('all_day', true)
    .neq('status', 'cancelled')
    .is('section_id', null)
    .order('starts_at')
  if (error) throw error
  return data
    .map(({ id, title, notes, starts_at, ends_at }) => ({
      id,
      title,
      notes,
      from: zonedParts(starts_at, timezone).date,
      to: zonedParts(ends_at ?? starts_at, timezone).date,
    }))
    .filter((b) => b.to > b.from)
}

// Class changes ---------------------------------------------------------------

export type ClassChangeInput =
  | { kind: 'cancelled'; note: string | null }
  | { kind: 'room_changed'; new_room: string; note: string | null }
  | { kind: 'late'; late_minutes: number; note: string | null }
  | {
      kind: 'rescheduled'
      new_date: string
      new_start: string
      new_end: string
      note: string | null
    }

/**
 * One change per class occurrence: setting a new one replaces the old. Not an upsert:
 * the column grants allow updating only the change fields, and ON CONFLICT DO UPDATE
 * would also set the key columns.
 */
export async function setClassChange(
  classroomId: string,
  slotId: string,
  date: string,
  change: ClassChangeInput,
) {
  const fields = {
    kind: change.kind,
    new_room: change.kind === 'room_changed' ? change.new_room : null,
    late_minutes: change.kind === 'late' ? change.late_minutes : null,
    new_date: change.kind === 'rescheduled' ? change.new_date : null,
    new_start: change.kind === 'rescheduled' ? change.new_start : null,
    new_end: change.kind === 'rescheduled' ? change.new_end : null,
    note: change.note,
  }
  const updated = await supabase
    .from('routine_exceptions')
    .update(fields)
    .eq('slot_id', slotId)
    .eq('date', date)
    .select('id')
  if (updated.error) throw updated.error
  if (updated.data.length > 0) return
  const { error } = await supabase
    .from('routine_exceptions')
    .insert({ classroom_id: classroomId, slot_id: slotId, date, ...fields })
  if (error) throw error
}

export async function clearClassChange(slotId: string, date: string) {
  const { data, error } = await supabase
    .from('routine_exceptions')
    .delete()
    .eq('slot_id', slotId)
    .eq('date', date)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can change the routine.')
}
