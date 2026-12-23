// Deletes the caller's own account. Deleting an auth user needs the service role, so this
// runs here, never in the app. The database enforces the rules (migration
// 20261224100000_account_deletion): the last admin of a classroom with members is refused,
// and classrooms where the caller is the only member go with them.
//
// Deploy: npx supabase functions deploy delete-account
// (SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.)

import { createClient } from 'npm:@supabase/supabase-js@2'

const CONFIRM = 'DELETE'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' })

  const authorization = req.headers.get('Authorization')
  if (!authorization) return json(401, { error: 'Sign in again to delete your account.' })

  const body = (await req.json().catch(() => null)) as { confirm?: unknown } | null
  if (body?.confirm !== CONFIRM) {
    return json(400, { error: `Type ${CONFIRM} to confirm.` })
  }

  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !anonKey || !serviceKey) return json(500, { error: 'Server is not configured.' })

  // As the caller: who they are, and what would block them.
  const asUser = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  })
  const { data: userData, error: userError } = await asUser.auth.getUser()
  if (userError || !userData.user)
    return json(401, { error: 'Sign in again to delete your account.' })
  const userId = userData.user.id

  const { data: blockers, error: blockersError } = await asUser.rpc('account_deletion_blockers')
  if (blockersError) return json(500, { error: blockersError.message })
  if (blockers.length > 0) {
    return json(409, {
      error: 'Make someone else admin, or delete the classroom, first.',
      classrooms: blockers,
    })
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })

  // Storage objects don't cascade with the user. A missing file or bucket is fine.
  await admin.storage.from('avatars').remove([`${userId}/avatar.webp`])

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
  if (deleteError) {
    // The database guard won a race with a role change made after the check above.
    const status = deleteError.message.includes('only admin') ? 409 : 500
    return json(status, { error: deleteError.message })
  }

  return json(200, { deleted: true })
})
