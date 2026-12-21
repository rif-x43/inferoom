import { Navigate, Outlet, useLocation } from 'react-router'
import { SplashScreen } from '@/components/brand/SplashScreen'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { rememberNextPath } from '@/lib/redirect'

export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <SplashScreen label="Restoring your session" />
  if (status === 'signedOut') {
    rememberNextPath(location.pathname + location.search)
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}
