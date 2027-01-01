import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from '@/features/auth/hooks/authContext'
import { queryPersister } from '@/lib/queryClient'
import { savedSession, supabase } from '@/lib/supabase'

const loading: AuthState = { status: 'loading', session: null, user: null }
const signedOut: AuthState = { status: 'signedOut', session: null, user: null }

/**
 * Opens with the session saved on the device, so saved data shows at once. An expired token is
 * renewed in the background; waiting for it would hold the app up, for good without a connection.
 */
function startState(): AuthState {
  // Coming back from Google, the new sign-in decides.
  const session = window.location.pathname === '/auth/callback' ? null : savedSession()
  return session ? { status: 'signedIn', session, user: session.user } : loading
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState(startState)

  useEffect(() => {
    // INITIAL_SESSION fires once the client has restored the session or finished the
    // PKCE code exchange on /auth/callback, so "loading" never flashes the login screen.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) setState({ status: 'signedIn', session, user: session.user })
      // No session yet, but still one on the device: there was no connection to renew it.
      else if (event === 'SIGNED_OUT' || !savedSession()) setState(signedOut)
      // Requests that failed while the token couldn't be renewed.
      if (event === 'TOKEN_REFRESHED') {
        void queryClient.refetchQueries({
          type: 'active',
          predicate: (query) => query.state.status === 'error',
        })
      }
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
