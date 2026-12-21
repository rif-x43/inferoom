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
