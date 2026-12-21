import { Link, useLocation } from 'react-router'
import { SplashScreen } from '@/components/brand/SplashScreen'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { useRedirectWhenSignedIn } from '@/features/auth/hooks/useRedirectWhenSignedIn'

/**
 * Google sends people back here with ?code=. The Supabase client exchanges it (PKCE)
 * on startup; the auth listener then flips to signedIn and we redirect.
 */
export function AuthCallbackPage() {
  const status = useRedirectWhenSignedIn()
  const { search, hash } = useLocation()
  const params = new URLSearchParams(search || hash.slice(1))
  const providerError = params.get('error_description') ?? params.get('error')

  if (providerError || status === 'signedOut') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <ErrorState
          title="Sign-in didn't finish"
          message={
            providerError ??
            'The sign-in link expired or was opened in a different browser. Please try again.'
          }
          action={
            <Button asChild className="rounded-full">
              <Link to="/login" replace>
                Back to sign in
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  return <SplashScreen label="Signing you in" />
}
