import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { SplashScreen } from '@/components/brand/SplashScreen'
import { Separator } from '@/components/ui/separator'
import { EmailOtpForm } from '@/features/auth/components/EmailOtpForm'
import { GoogleButton } from '@/features/auth/components/GoogleButton'
import { useRedirectWhenSignedIn } from '@/features/auth/hooks/useRedirectWhenSignedIn'

export function LoginPage() {
  const status = useRedirectWhenSignedIn()
  if (status !== 'signedOut') return <SplashScreen />

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_30%_60%,rgba(99,102,241,0.35),transparent_70%),radial-gradient(40%_40%_at_80%_10%,rgba(124,124,248,0.18),transparent_70%)]"
        />
        <Logo variant="lockup" className="relative h-9 self-start" />
        <div className="relative max-w-lg space-y-5">
          <h1 className="text-3xl leading-[1.05] font-semibold tracking-tight xl:text-3xl">
            Your class,
            <br />
            organized.
          </h1>
          <p className="text-xl text-muted-foreground">
            Routine changes, exams, announcements and chat for your section, all in one place.
          </p>
        </div>
        <p className="relative text-sm text-muted-foreground">Made by Arena Labs</p>
      </aside>

      <main className="flex flex-col bg-card/40 px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:border-l">
        <Logo variant="lockup" className="h-7 self-start lg:hidden" />

        <div className="mx-auto my-auto w-full max-w-sm space-y-8 py-10">
          <div className="space-y-2">
            <h2 className="text-3xl font-semibold tracking-tight">Sign in</h2>
            <p className="text-muted-foreground">
              No password. Use Google or a code sent to your email.
            </p>
          </div>

          <GoogleButton />

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs tracking-wider text-muted-foreground uppercase">or</span>
            <Separator className="flex-1" />
          </div>

          <EmailOtpForm />

          <p className="text-sm text-pretty text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
            By continuing, you agree to the <Link to="/terms">terms of use</Link> and the{' '}
            <Link to="/privacy">privacy policy</Link>.
          </p>
        </div>

        <nav
          aria-label="About Inferoom"
          className="flex justify-center gap-4 text-sm text-muted-foreground [&_a:hover]:text-foreground"
        >
          <Link to="/about">About</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </nav>
      </main>
    </div>
  )
}
