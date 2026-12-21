import { useContext } from 'react'
import { AuthContext, type AuthState } from '@/features/auth/hooks/authContext'

export function useAuth(): AuthState {
  const state = useContext(AuthContext)
  if (!state) throw new Error('useAuth must be used inside <AuthProvider>')
  return state
}

/** For screens behind <RequireAuth>, where a user is guaranteed. */
export function useUser() {
  const state = useAuth()
  if (state.status !== 'signedIn') throw new Error('useUser called without a signed-in user')
  return state.user
}
