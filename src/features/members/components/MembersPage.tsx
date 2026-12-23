import { PageHeader } from '@/components/PageHeader'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { MembersList } from '@/features/members/components/MembersList'
import { isAdmin } from '@/lib/roles'

/** Everyone in the classroom can see who's in it; admins also manage roles here. */
export function MembersPage() {
  const classroom = useCurrentClassroom()
  return (
    <div className="space-y-8">
      <PageHeader
        title="Members"
        context={`${classroom.name} · ${String(classroom.member_count)} ${
          classroom.member_count === 1 ? 'member' : 'members'
        }`}
      />
      <MembersList classroomId={classroom.id} canManage={isAdmin(classroom.role)} />
    </div>
  )
}
