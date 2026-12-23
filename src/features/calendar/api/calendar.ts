import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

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
