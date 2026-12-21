import { ChevronRight, Settings, Users } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { LeaveClassroomButton } from '@/features/classrooms/components/LeaveClassroomButton'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { roleLabel } from '@/lib/roles'

export function MoreSection() {
  const classroom = useCurrentClassroom()

  return (
    <div className="space-y-8">
      <PageHeader title="More" description={classroom.name} />

      <section className="space-y-4 rounded-3xl border bg-card p-5">
        {classroom.description && (
          <p className="text-sm text-muted-foreground">{classroom.description}</p>
        )}
        <div className="flex items-center gap-3 text-sm">
          <Users className="size-4 text-muted-foreground" />
          {classroom.member_count} {classroom.member_count === 1 ? 'member' : 'members'}
          <Badge variant="secondary" className="ml-auto rounded-full">
            You: {roleLabel[classroom.role]}
          </Badge>
        </div>
      </section>

      <nav className="divide-y rounded-3xl border bg-card" aria-label="Classroom options">
        {classroom.role === 'admin' && (
          <Link
            to={`/c/${classroom.id}/settings`}
            className="flex items-center gap-3 rounded-t-3xl px-5 py-4 text-sm font-medium hover:bg-secondary/50"
          >
            <Settings className="size-4 text-muted-foreground" />
            Settings, invites and members
            <ChevronRight className="ml-auto size-4 text-muted-foreground" />
          </Link>
        )}
        <div className="p-2">
          <LeaveClassroomButton classroom={classroom} />
        </div>
      </nav>
    </div>
  )
}
