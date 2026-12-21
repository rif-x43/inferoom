import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

export type MyClassroom = Database['public']['Functions']['my_classrooms']['Returns'][number]

export type ClassroomInput = { name: string; description: string | null }

export async function fetchMyClassrooms(): Promise<MyClassroom[]> {
  const { data, error } = await supabase.rpc('my_classrooms')
  if (error) throw error
  return data
}

export async function createClassroom({ name, description }: ClassroomInput) {
  const { data, error } = await supabase.rpc('create_classroom', {
    p_name: name,
    ...(description ? { p_description: description } : {}),
  })
  if (error) throw error
  return data
}

export async function updateClassroom(id: string, input: ClassroomInput) {
  const { data, error } = await supabase.from('classrooms').update(input).eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only admins can change classroom settings.')
}

export async function deleteClassroom(id: string) {
  const { data, error } = await supabase.from('classrooms').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only admins can delete a classroom.')
}
