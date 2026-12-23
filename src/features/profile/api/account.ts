import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/** The word the delete-account dialog asks for; the Edge Function checks it too. */
export const DELETE_CONFIRM = 'DELETE'

export type DeletionBlocker = { classroom_id: string; name: string }

export async function fetchDeletionBlockers(): Promise<DeletionBlocker[]> {
  const { data, error } = await supabase.rpc('account_deletion_blockers')
  if (error) throw error
  return data
}

/** Runs in the delete-account Edge Function: removing an auth user needs the service role. */
export async function deleteAccount() {
  const result = await supabase.functions.invoke('delete-account', {
    body: { confirm: DELETE_CONFIRM },
  })
  // supabase-js types this as any.
  const error: unknown = result.error
  if (!error) return
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? "Couldn't delete your account. Try again.")
  }
  throw error instanceof Error ? error : new Error("Couldn't delete your account. Try again.")
}
