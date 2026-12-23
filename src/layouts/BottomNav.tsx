import { NavLink } from 'react-router'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { phoneTabs } from '@/layouts/navigation'
import { cn } from '@/lib/utils'

/** Phones, inside a classroom only: five tabs; the rest is in the top bar's classroom menu. */
export function BottomNav({ classroom }: { classroom: MyClassroom }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 pr-safe pb-safe pl-safe backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1 py-1">
        {phoneTabs(classroom).map(({ to, label, icon: Icon, end }) => (
          <li key={label} className="min-w-0 flex-1 basis-0">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'group flex min-h-12 flex-col items-center justify-center gap-1 text-xs transition-colors',
                  isActive ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'grid h-7 w-14 place-items-center rounded-full transition-colors',
                      isActive ? 'bg-selected text-accent' : 'group-active:bg-pressed',
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
