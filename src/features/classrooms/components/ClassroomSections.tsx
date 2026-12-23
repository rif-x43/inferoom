import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'

// Placeholders until each v1 feature lands. Each section keeps its own URL already.

function SectionPlaceholder({ title, message }: { title: string; message: string }) {
  const classroom = useCurrentClassroom()
  return (
    <div className="space-y-8">
      <PageHeader title={title} context={classroom.name} />
      <EmptyState title={`${title} is on the way`} message={message} />
    </div>
  )
}

export function CalendarSection() {
  return (
    <SectionPlaceholder
      title="Calendar"
      message="Classes, exams, deadlines and events for this classroom will all show up here."
    />
  )
}

export function AnnouncementsSection() {
  return (
    <SectionPlaceholder
      title="Announcements"
      message="Pinned and urgent notices from your CRs will appear here."
    />
  )
}

export function ChatSection() {
  return (
    <SectionPlaceholder
      title="Chat"
      message="Threads, replies and a resource channel for Drive links are coming here."
    />
  )
}
