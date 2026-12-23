import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from '@/features/auth/hooks/authContext'
import { queryPersister } from '@/lib/queryClient'
import { supabase } from '@/lib/supabase'

const loading: AuthState = { status: 'loading', session: null, user: null }
const signedOut: AuthState = { status: 'signedOut', session: null, user: null }

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>(loading)

  useEffect(() => {
    // INITIAL_SESSION fires once the client has restored the session or finished the
    // PKCE code exchange on /auth/callback, so "loading" never flashes the login screen.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState(session ? { status: 'signedIn', session, user: session.user } : signedOut)
      // Shared phones: never leave one person's classrooms in the cache for the next.
      if (event === 'SIGNED_OUT') {
        queryClient.clear()
        void queryPersister.removeClient()
      }
    })
    return () => {
      data.subscription.unsubscribe()
    }
  }, [queryClient])

  return <AuthContext value={state}>{children}</AuthContext>
}
