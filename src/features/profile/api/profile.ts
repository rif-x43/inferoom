import { supabase } from '@/lib/supabase'

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export const FULL_NAME_MAX = 80

export async function updateFullName(userId: string, fullName: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName.trim() })
    .eq('id', userId)
  if (error) throw error
}
