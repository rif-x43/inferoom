import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

const AVATARS = 'avatars'
/**
 * Signed avatar URLs last a day and are saved with the query cache, so a reload paints the
 * photo at once instead of a fallback first. Refreshed after half their life.
 */
export const AVATAR_URL_SECONDS = 24 * 60 * 60

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, avatar_path, bio')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export type Profile = Awaited<ReturnType<typeof fetchProfile>>
export type ProfileInput = { full_name: string; bio: string | null }

export async function updateProfile(userId: string, input: ProfileInput) {
  const { data, error } = await supabase
    .from('profiles')
    .update(input)
    .eq('id', userId)
    .select('id')
  if (error) throw error
  expectAffected(data, "Couldn't save your profile.")
}

/** null when not set. Readable by the owner and their classrooms' admins and moderators. */
export async function fetchStudentId(userId: string) {
  const { data, error } = await supabase
    .from('profile_private')
    .select('student_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data?.student_id ?? null
}

export async function setStudentId(userId: string, studentId: string | null) {
  if (studentId === null) {
    const { error } = await supabase.from('profile_private').delete().eq('user_id', userId)
    if (error) throw error
    return
  }
  // Update first: the column grants allow updating only student_id, so no upsert.
  const updated = await supabase
    .from('profile_private')
    .update({ student_id: studentId })
    .eq('user_id', userId)
    .select('user_id')
  if (updated.error) throw updated.error
  if (updated.data.length > 0) return
  const { error } = await supabase
    .from('profile_private')
    .insert({ user_id: userId, student_id: studentId })
  if (error) throw error
}

const avatarPath = (userId: string) => `${userId}/avatar.webp`

/** Stores a 256 px WebP and points the profile at it. */
export async function uploadAvatar(userId: string, file: Blob) {
  const path = avatarPath(userId)
  const { error } = await supabase.storage
    .from(AVATARS)
    .upload(path, file, { upsert: true, contentType: 'image/webp', cacheControl: '3600' })
  if (error) throw error
  const { data, error: profileError } = await supabase
    .from('profiles')
    .update({ avatar_path: path })
    .eq('id', userId)
    .select('id')
  if (profileError) throw profileError
  expectAffected(data, "Couldn't save your photo.")
}

/** Back to the Google photo, or initials. */
export async function removeAvatar(userId: string) {
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ avatar_path: null })
    .eq('id', userId)
  if (profileError) throw profileError
  const { error } = await supabase.storage.from(AVATARS).remove([avatarPath(userId)])
  if (error) throw error
}

/** One request for many avatars: path -> signed URL. A plain object, so it stays JSON. */
export async function fetchAvatarUrls(
  paths: readonly string[],
): Promise<Partial<Record<string, string>>> {
  if (paths.length === 0) return {}
  const { data, error } = await supabase.storage
    .from(AVATARS)
    .createSignedUrls([...paths], AVATAR_URL_SECONDS)
  if (error) throw error
  const urls: Partial<Record<string, string>> = {}
  for (const item of data) {
    if (item.path && item.signedUrl) urls[item.path] = item.signedUrl
  }
  return urls
}

export const FULL_NAME_MAX = 80

export async function updateFullName(userId: string, fullName: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName.trim() })
    .eq('id', userId)
  if (error) throw error
}
