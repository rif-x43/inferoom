import { NavLink } from 'react-router'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { phoneTabs } from '@/layouts/navigation'
import { cn } from '@/lib/utils'

/**
 * Phones, inside a classroom only: five icon tabs, named for screen readers; the rest is in
 * the top bar's classroom menu. The selected tab is a circle, like the sidebar rail.
 */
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
              aria-label={label}
              className="group flex min-h-12 items-center justify-center"
            >
              {({ isActive }) => (
                <span
                  className={cn(
                    'grid size-12 place-items-center rounded-full transition-colors',
                    isActive
                      ? 'bg-selected text-accent'
                      : 'text-muted-foreground group-hover:bg-hover group-active:bg-pressed',
                  )}
                >
                  <Icon className="size-6" aria-hidden="true" />
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
