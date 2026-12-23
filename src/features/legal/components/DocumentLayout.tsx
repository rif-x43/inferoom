import { Link, NavLink, Outlet } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { CONTACT_EMAIL } from '@/lib/contact'
import { cn } from '@/lib/utils'

const PAGES = [
  { to: '/about', label: 'About' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
]

/** Public pages (no sign-in needed): about, privacy and terms. */
export function DocumentLayout() {
  const { status } = useAuth()

  return (
    <div className="min-h-dvh">
      <header className="border-b pt-safe">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-4 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
          <Link to="/" aria-label="Inferoom" className="shrink-0">
            <Logo variant="mark" decorative className="size-7 sm:hidden" />
            <Logo variant="lockup" decorative className="hidden h-7 sm:block" />
          </Link>
          <nav aria-label="About Inferoom" className="flex-1">
            <ul className="flex gap-1">
              {PAGES.map((page) => (
                <li key={page.to}>
                  <NavLink
                    to={page.to}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-control items-center rounded-full px-3 text-sm transition-colors hover:bg-hover active:bg-pressed',
                        isActive
                          ? 'bg-selected font-semibold text-foreground'
                          : 'text-muted-foreground',
                      )
                    }
                  >
                    {page.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {status !== 'loading' && (
            <Button asChild variant="ghost" size="sm" className="hidden shrink-0 sm:inline-flex">
              <Link to={status === 'signedIn' ? '/' : '/login'}>
                {status === 'signedIn' ? 'Open Inferoom' : 'Sign in'}
              </Link>
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-[max(1rem,env(safe-area-inset-left))] pt-12 pb-[max(4rem,env(safe-area-inset-bottom))]">
        <Outlet />
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-3xl flex-wrap justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground">
          <span>Made by Arena Labs</span>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground">
            {CONTACT_EMAIL}
          </a>
        </div>
      </footer>
    </div>
  )
}
