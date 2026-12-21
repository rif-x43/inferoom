import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { consumeNextPath } from '@/lib/redirect'

/** Once signed in, go to the remembered path (e.g. /join/:code) or the dashboard. */
export function useRedirectWhenSignedIn() {
  const { status } = useAuth()
  const navigate = useNavigate()
  // The ref survives StrictMode's double effect run, so the stored path is used once.
  const redirected = useRef(false)

  useEffect(() => {
    if (status !== 'signedIn' || redirected.current) return
    redirected.current = true
    void navigate(consumeNextPath(), { replace: true })
  }, [status, navigate])

  return status
}
