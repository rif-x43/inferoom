import type { ClassroomRole } from '@/lib/roles'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

export async function fetchMembers(classroomId: string) {
  const { data, error } = await supabase
    .from('classroom_members')
    .select(
      'user_id, role, joined_at, section_id, profile:profiles(full_name, avatar_url, avatar_path, bio)',
    )
    .eq('classroom_id', classroomId)
  if (error) throw error
  return data
}

export type Member = Awaited<ReturnType<typeof fetchMembers>>[number]

export async function setMemberRole(classroomId: string, userId: string, role: ClassroomRole) {
  const { data, error } = await supabase
    .from('classroom_members')
    .update({ role })
    .eq('classroom_id', classroomId)
    .eq('user_id', userId)
    .select('user_id')
  if (error) throw error
  expectAffected(data, 'You can only change the role of people below you.')
}

/** Removing someone else (admin) or yourself (leaving) is the same delete; RLS decides. */
export async function removeMember(classroomId: string, userId: string) {
  const { data, error } = await supabase
    .from('classroom_members')
    .delete()
    .eq('classroom_id', classroomId)
    .eq('user_id', userId)
    .select('user_id')
  if (error) throw error
  expectAffected(data, 'You can only remove people below you.')
}
