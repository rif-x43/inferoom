import { supabase } from '@/lib/supabase'
import { expectAffected } from '@/lib/supabaseResult'

export const INVITE_CODE_LENGTH = 8

/** Same rules as public.normalize_invite_code(). */
export function normalizeInviteCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function formatInviteCode(code: string) {
  return `${code.slice(0, 4)}-${code.slice(4)}`
}

export function inviteUrl(code: string) {
  return `${window.location.origin}/join/${code}`
}

export async function fetchActiveInvite(classroomId: string) {
  const { data, error } = await supabase
    .from('classroom_invites')
    .select('id, code, expires_at, max_uses, use_count, created_at')
    .eq('classroom_id', classroomId)
    .eq('revoked', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

export type ActiveInvite = NonNullable<Awaited<ReturnType<typeof fetchActiveInvite>>>

export type InviteOptions = { expiresAt: string | null; maxUses: number | null }

export async function regenerateInvite(classroomId: string, { expiresAt, maxUses }: InviteOptions) {
  const { data, error } = await supabase.rpc('regenerate_invite', {
    p_classroom_id: classroomId,
    ...(expiresAt ? { p_expires_at: expiresAt } : {}),
    ...(maxUses ? { p_max_uses: maxUses } : {}),
  })
  if (error) throw error
  return data
}

export async function revokeInvite(inviteId: string) {
  const { data, error } = await supabase
    .from('classroom_invites')
    .update({ revoked: true })
    .eq('id', inviteId)
    .select('id')
  if (error) throw error
  expectAffected(data, 'Only admins can revoke invites.')
}

export async function previewInvite(code: string) {
  const { data, error } = await supabase.rpc('preview_invite', { p_code: code })
  if (error) throw error
  return data[0] ?? null
}

/** The classroom this code points at if I'm already a member of it, else null. */
export async function inviteMembership(code: string) {
  const { data, error } = await supabase.rpc('invite_membership', { p_code: code })
  if (error) throw error
  // A scalar null comes back as null whatever the generated type says.
  return (data as string | null) ?? null
}

export async function joinClassroom(code: string) {
  const { data, error } = await supabase.rpc('join_classroom', { p_code: code })
  if (error) throw error
  return data
}
