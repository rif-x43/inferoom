import { BookOpen, ChevronRight, Settings, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ClassroomAvatar } from '@/components/ClassroomAvatar'
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { LeaveClassroomButton } from '@/features/classrooms/components/LeaveClassroomButton'
import { useMySections } from '@/features/classrooms/hooks/useClassrooms'
import { sectionLabel } from '@/features/routine/model'
import { canModerate, isAdmin, roleLabel } from '@/lib/roles'

type MenuProps = {
  classroom: MyClassroom
  onNavigate: () => void
  /** The classroom switcher, shown under the classroom's own options. */
  children: ReactNode
}

/**
 * Phones: the sheet behind the classroom name in the top bar. It holds what the desktop
 * sidebar's More page holds (info, members, settings, leave), then the classroom switcher.
 */
export function ClassroomMenu({ classroom, onNavigate, children }: MenuProps) {
  const sections = useMySections()
  const section = sections.data?.[classroom.id]
  const members = `${classroom.member_count} ${classroom.member_count === 1 ? 'member' : 'members'}`
  const meta = [
    roleLabel[classroom.role],
    section === null ? 'No section picked' : section && sectionLabel(section),
    members,
  ].filter(Boolean)

  return (
    <div className="space-y-6">
      <SheetHeader className="flex items-start gap-3 space-y-0">
        <ClassroomAvatar classroom={classroom} className="size-11" />
        <div className="min-w-0 flex-1 space-y-1">
          <SheetTitle className="text-xl text-pretty">{classroom.name}</SheetTitle>
          <SheetDescription>{meta.join(' · ')}</SheetDescription>
        </div>
      </SheetHeader>
      {classroom.description && (
        <p className="text-sm text-pretty text-muted-foreground">{classroom.description}</p>
      )}

      <nav className="divide-y rounded-2xl border" aria-label="Classroom options">
        <MenuLink to={`/c/${classroom.id}/members`} icon={Users} onClick={onNavigate}>
          Members
        </MenuLink>
        {canModerate(classroom.role) && (
          <MenuLink to={`/c/${classroom.id}/courses`} icon={BookOpen} onClick={onNavigate}>
            Courses & Sections
          </MenuLink>
        )}
        {isAdmin(classroom.role) && (
          <MenuLink to={`/c/${classroom.id}/settings`} icon={Settings} onClick={onNavigate}>
            Settings and invites
          </MenuLink>
        )}
        <div className="p-1">
          <LeaveClassroomButton classroom={classroom} />
        </div>
      </nav>

      <section className="space-y-2" aria-labelledby="switch-classroom">
        <h3 id="switch-classroom" className="px-2 text-sm font-semibold text-muted-foreground">
          Switch classroom
        </h3>
        {children}
      </section>
    </div>
  )
}

type LinkProps = {
  to: string
  icon: typeof Users
  onClick: () => void
  children: ReactNode
}

function MenuLink({ to, icon: Icon, onClick, children }: LinkProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex min-h-control items-center gap-3 px-4 text-sm font-semibold transition-colors first:rounded-t-2xl hover:bg-hover active:bg-pressed"
    >
      <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      {children}
      <ChevronRight className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}
