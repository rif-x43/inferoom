import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

type MyClassroomRow = Database['public']['Functions']['my_classrooms']['Returns'][number]

/** Generated types can't infer nullability for function return columns; description is nullable. */
export type MyClassroom = Omit<MyClassroomRow, 'description'> & { description: string | null }

export type ClassroomInput = { name: string; description: string | null }

export async function fetchMyClassrooms(): Promise<MyClassroom[]> {
  const { data, error } = await supabase.rpc('my_classrooms')
  if (error) throw error
  return data
}

export type MySection = { name: string; parent_id: string | null }

/**
 * Classroom id → my section there (null when I haven't picked one), in one request.
 * A plain object, not a Map: query data is saved to the device as JSON.
 */
export async function fetchMySections(
  userId: string,
): Promise<Partial<Record<string, MySection | null>>> {
  const { data, error } = await supabase
    .from('classroom_members')
    .select('classroom_id, section:sections (name, parent_id)')
    .eq('user_id', userId)
  if (error) throw error
  return Object.fromEntries(data.map((row) => [row.classroom_id, row.section]))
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
