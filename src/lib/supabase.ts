import { createClient, type Session } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { env } from '@/lib/env'

/** supabase-js's own default, named here so the saved session can be read at startup. */
const SESSION_KEY = `sb-${new URL(env.supabaseUrl).hostname.split('.')[0] ?? ''}-auth-token`

/**
 * The session on this device, even when its token has expired. supabase-js deletes it when the
 * server turns it down, and keeps it when there was just no connection.
 */
export function savedSession(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as Session | null
    return session?.access_token && session.refresh_token && session.user.id ? session : null
  } catch {
    return null
  }
}

const asNobody = `Bearer ${env.supabaseAnonKey}`

/**
 * While an expired token can't be renewed, supabase-js sends requests without a user. Row level
 * security would answer with nothing, and that would replace the data saved on the device. So
 * they fail like any request without a connection.
 */
const fetchAsUser: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input)
  const signingIn = url.startsWith(`${env.supabaseUrl}/auth/`)
  if (!signingIn && new Headers(init?.headers).get('Authorization') === asNobody && savedSession())
    return Promise.reject(new TypeError('Failed to fetch'))
  return fetch(input, init)
}

export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: SESSION_KEY,
  },
  global: { fetch: fetchAsUser },
})
