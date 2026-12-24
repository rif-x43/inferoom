import { EmptyState } from '@/components/states/EmptyState'
import { ListRow } from '@/components/ListRow'
import type { AdminClassroom } from '@/features/admin/api/admin'
import { countOf, postedInline } from '@/features/admin/format'

/** Biggest first. No links: being a platform admin doesn't open anyone's classroom. */
export function AdminClassroomList({ classrooms }: { classrooms: AdminClassroom[] }) {
  if (classrooms.length === 0) {
    return <EmptyState size="compact" title="No classrooms yet" />
  }
  return (
    <ul className="divide-y border-y">
      {classrooms.map((c) => (
        <ListRow
          key={c.id}
          title={c.name}
          meta={`${c.creator_name ? `By ${c.creator_name}` : 'Creator deleted their account'} · made ${postedInline(c.created_at)}`}
          trailing={countOf(c.members, 'member')}
          trailingMeta={`Active ${postedInline(c.last_activity_at)}`}
        />
      ))}
    </ul>
  )
}
