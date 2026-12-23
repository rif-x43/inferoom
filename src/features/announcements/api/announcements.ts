import type { QueryData } from '@supabase/supabase-js'
import { Constants, type Enums } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

export type AnnouncementCategory = Enums<'announcement_category'>
export const announcementCategories = Constants.public.Enums.announcement_category

/** A category, or every post. */
export type AnnouncementFilter = AnnouncementCategory | 'all'

/** Posts per page of the unpinned list. */
export const PAGE_SIZE = 20
/** Pinned posts load in one go; more than this many pins is a pile, not a pin. */
const PINNED_LIMIT = 20

const COLUMNS =
  'id, classroom_id, section_id, category, title, body, pinned_at, created_at, updated_at, author:profiles!announcements_author_id_fkey(full_name)'

function baseQuery(classroomId: string, filter: AnnouncementFilter) {
  const query = supabase.from('announcements').select(COLUMNS).eq('classroom_id', classroomId)
  return filter === 'all' ? query : query.eq('category', filter)
}

export type Announcement = QueryData<ReturnType<typeof baseQuery>>[number]

export async function fetchPinned(
  classroomId: string,
  filter: AnnouncementFilter,
): Promise<Announcement[]> {
  const { data, error } = await baseQuery(classroomId, filter)
    .not('pinned_at', 'is', null)
    .order('pinned_at', { ascending: false })
    .limit(PINNED_LIMIT)
  if (error) throw error
  return data
}

/** One page of unpinned posts, newest first, older than `before` (a created_at). */
export async function fetchPage(
  classroomId: string,
  filter: AnnouncementFilter,
  before: string | null,
): Promise<Announcement[]> {
  let query = baseQuery(classroomId, filter).is('pinned_at', null)
  if (before) query = query.lt('created_at', before)
  const { data, error } = await query.order('created_at', { ascending: false }).limit(PAGE_SIZE)
  if (error) throw error
  return data
}

/** When the newest post I can see was made, or null when there are none. */
export async function fetchLatestAt(classroomId: string) {
  const { data, error } = await supabase
    .from('announcements')
    .select('created_at')
    .eq('classroom_id', classroomId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data?.created_at ?? null
}

export type AnnouncementInput = {
  category: AnnouncementCategory
  title: string
  body: string | null
  /** null = the whole class. */
  section_id: string | null
  pinned: boolean
}

export async function createAnnouncement(classroomId: string, input: AnnouncementInput) {
  const { pinned, ...fields } = input
  const { error } = await supabase.from('announcements').insert({
    classroom_id: classroomId,
    ...fields,
    pinned_at: pinned ? new Date().toISOString() : null,
  })
  if (error) throw error
}

/** Keeps the original pin time when a pinned post stays pinned, so its place holds. */
export async function updateAnnouncement(
  id: string,
  input: AnnouncementInput,
  pinnedAt: string | null,
) {
  const { pinned, ...fields } = input
  const { data, error } = await supabase
    .from('announcements')
    .update({
      ...fields,
      pinned_at: pinned ? (pinnedAt ?? new Date().toISOString()) : null,
    })
    .eq('id', id)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can edit announcements.')
}

export async function setPinned(id: string, pinned: boolean) {
  const { data, error } = await supabase
    .from('announcements')
    .update({ pinned_at: pinned ? new Date().toISOString() : null })
    .eq('id', id)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can pin announcements.')
}

export async function deleteAnnouncement(id: string) {
  const { data, error } = await supabase.from('announcements').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only moderators and admins can delete announcements.')
}
