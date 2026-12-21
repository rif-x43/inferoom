import { Plus, Settings, Ticket } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { classroomSections, sectionHref } from '@/features/classrooms/classroomSections'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { JoinByCodeDialog } from '@/features/invites/components/JoinByCodeDialog'
import { UserMenu } from '@/layouts/UserMenu'
import { cn } from '@/lib/utils'

const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary/15 text-foreground'
      : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
  )

export function Sidebar({ classroomId }: { classroomId: string | undefined }) {
  const classrooms = useMyClassrooms()
  const current = classrooms.data?.find((c) => c.id === classroomId)

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card/50 lg:flex">
      <Link to="/" className="px-6 pt-7 pb-6" aria-label="Inferoom home">
        <Logo variant="lockup" decorative className="h-7" />
      </Link>

      <nav className="flex-1 space-y-7 overflow-y-auto px-3 pb-6" aria-label="Main">
        {current && (
          <section className="space-y-1">
            <h2 className="truncate px-4 pb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {current.name}
            </h2>
            {classroomSections.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={sectionHref(current.id, path)}
                end={!path}
                className={itemClass}
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
            {current.role === 'admin' && (
              <NavLink to={sectionHref(current.id, 'settings')} className={itemClass}>
                <Settings className="size-4" />
                Settings
              </NavLink>
            )}
          </section>
        )}

        <section className="space-y-1">
          <h2 className="px-4 pb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Classrooms
          </h2>
          {classrooms.isPending &&
            Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="mx-2 h-9 rounded-full" />
            ))}
          {classrooms.isError && (
            <p className="px-4 text-sm text-muted-foreground">Couldn't load classrooms.</p>
          )}
          {classrooms.data?.map((c) => (
            <NavLink
              key={c.id}
              to={`/c/${c.id}`}
              className={() =>
                itemClass({ isActive: c.id === classroomId && current?.id === c.id })
              }
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-secondary text-[11px] font-bold text-accent">
                {c.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="truncate">{c.name}</span>
            </NavLink>
          ))}
          <div className="flex gap-2 px-2 pt-2">
            <CreateClassroomDialog
              trigger={
                <Button variant="secondary" size="sm" className="flex-1 rounded-full">
                  <Plus />
                  Create
                </Button>
              }
            />
            <JoinByCodeDialog
              trigger={
                <Button variant="secondary" size="sm" className="flex-1 rounded-full">
                  <Ticket />
                  Join
                </Button>
              }
            />
          </div>
        </section>
      </nav>

      <div className="border-t p-3">
        <UserMenu showName />
      </div>
    </aside>
  )
}
