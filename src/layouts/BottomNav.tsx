import { NavLink } from 'react-router'
import { classroomSections, sectionHref } from '@/features/classrooms/classroomSections'
import { cn } from '@/lib/utils'

export function BottomNav({ classroomId }: { classroomId: string }) {
  return (
    <nav
      aria-label="Classroom"
      className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between rounded-full border bg-popover/90 p-2 shadow-overlay shadow-black/40 backdrop-blur-md">
        {classroomSections.map(({ path, shortLabel, icon: Icon }) => (
          <li key={path} className="flex-1">
            <NavLink
              to={sectionHref(classroomId, path)}
              end={!path}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 rounded-full py-2 text-xs font-semibold transition-colors',
                  isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                )
              }
            >
              <Icon className="size-5" />
              {shortLabel}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
