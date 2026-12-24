import type { Database } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

type MyClassroomRow = Database['public']['Functions']['my_classrooms']['Returns'][number]

/** Generated types can't infer nullability for function return columns. */
export type MyClassroom = Omit<MyClassroomRow, 'description' | 'avatar_icon' | 'avatar_path'> & {
  description: string | null
  /** A key from ClassroomAvatar's icon set; unknown keys show initials. */
  avatar_icon: string | null
  /** An uploaded photo; wins over the icon. */
  avatar_path: string | null
}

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
  // The photo first, while we're still its admin (a no-op when there is none).
  const { error: photoError } = await supabase.storage.from(AVATARS).remove([avatarPath(id)])
  if (photoError) throw photoError
  const { data, error } = await supabase.from('classrooms').delete().eq('id', id).select('id')
  if (error) throw error
  expectAffected(data, 'Only the creator can delete a classroom.')
}

const AVATARS = 'classroom-avatars'
/**
 * Signed avatar URLs last a day and are saved with the query cache, so a reload paints the
 * photo at once instead of a fallback first. Refreshed after half their life.
 */
export const CLASSROOM_AVATAR_URL_SECONDS = 24 * 60 * 60
const avatarPath = (classroomId: string) => `${classroomId}/avatar.webp`

export type ClassroomAvatarChoice =
  { kind: 'initials' } | { kind: 'icon'; icon: string } | { kind: 'photo'; file: Blob }

/** Admins only (RLS). A photo is a 256 px WebP; picking anything else deletes the photo. */
export async function setClassroomAvatar(
  classroom: Pick<MyClassroom, 'id' | 'avatar_path'>,
  choice: ClassroomAvatarChoice,
) {
  const path = avatarPath(classroom.id)
  if (choice.kind === 'photo') {
    const { error } = await supabase.storage
      .from(AVATARS)
      .upload(path, choice.file, { upsert: true, contentType: 'image/webp', cacheControl: '3600' })
    if (error) throw error
  }
  const { data, error } = await supabase
    .from('classrooms')
    .update({
      avatar_icon: choice.kind === 'icon' ? choice.icon : null,
      avatar_path: choice.kind === 'photo' ? path : null,
    })
    .eq('id', classroom.id)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only admins can change the classroom picture.')
  if (choice.kind !== 'photo' && classroom.avatar_path) {
    const { error: removeError } = await supabase.storage.from(AVATARS).remove([path])
    if (removeError) throw removeError
  }
}

/** One request for many classroom photos: path -> signed URL. A plain object, so it stays JSON. */
export async function fetchClassroomAvatarUrls(
  paths: readonly string[],
): Promise<Partial<Record<string, string>>> {
  if (paths.length === 0) return {}
  const { data, error } = await supabase.storage
    .from(AVATARS)
    .createSignedUrls([...paths], CLASSROOM_AVATAR_URL_SECONDS)
  if (error) throw error
  const urls: Partial<Record<string, string>> = {}
  for (const item of data) {
    if (item.path && item.signedUrl) urls[item.path] = item.signedUrl
  }
  return urls
}
