import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

/** Whether I'm a platform admin. RLS shows each user only their own row. */
export async function fetchIsPlatformAdmin(userId: string) {
  const { data, error } = await supabase
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data !== null
}

/** Every headline number in one row. Raises 42501 for anyone but a platform admin. */
export async function fetchAdminOverview() {
  const { data, error } = await supabase.rpc('admin_overview').single()
  if (error) throw error
  return data
}

/** The last 30 days (Asia/Dhaka), oldest first. */
export async function fetchAdminDaily() {
  const { data, error } = await supabase.rpc('admin_daily')
  if (error) throw error
  return data
}

type ClassroomRow = Database['public']['Functions']['admin_classrooms']['Returns'][number]

/** The 100 biggest classrooms, biggest first. */
export async function fetchAdminClassrooms() {
  const { data, error } = await supabase.rpc('admin_classrooms')
  if (error) throw error
  // A creator who deleted their account leaves creator_name null; the generated type says string.
  return data as (Omit<ClassroomRow, 'creator_name'> & { creator_name: string | null })[]
}

/** The RPCs raise 42501 for anyone who isn't a platform admin. */
export function isNotPlatformAdmin(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '42501'
}

export type AdminOverview = Awaited<ReturnType<typeof fetchAdminOverview>>
export type AdminDay = Awaited<ReturnType<typeof fetchAdminDaily>>[number]
export type AdminClassroom = Awaited<ReturnType<typeof fetchAdminClassrooms>>[number]
