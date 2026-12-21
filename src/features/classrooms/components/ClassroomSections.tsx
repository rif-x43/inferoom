import { CalendarDays, Clock, Megaphone, MessagesSquare, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'

// Placeholders until each v1 feature lands. Each section keeps its own URL already.

function SectionPlaceholder({
  title,
  icon,
  message,
}: {
  title: string
  icon: LucideIcon
  message: string
}) {
  const classroom = useCurrentClassroom()
  return (
    <div className="space-y-8">
      <PageHeader title={title} description={classroom.name} />
      <EmptyState
        icon={icon}
        title={`${title} is on the way`}
        message={message}
        className="rounded-3xl border border-dashed bg-card/40"
      />
    </div>
  )
}

export function CalendarSection() {
  return (
    <SectionPlaceholder
      title="Calendar"
      icon={CalendarDays}
      message="Classes, exams, deadlines and events for this classroom will all show up here."
    />
  )
}

export function RoutineSection() {
  return (
    <SectionPlaceholder
      title="Routine"
      icon={Clock}
      message="Today's classes and live updates like room changes or cancellations will live here."
    />
  )
}

export function AnnouncementsSection() {
  return (
    <SectionPlaceholder
      title="Announcements"
      icon={Megaphone}
      message="Pinned and urgent notices from your CRs will appear here."
    />
  )
}

export function ChatSection() {
  return (
    <SectionPlaceholder
      title="Chat"
      icon={MessagesSquare}
      message="Threads, replies and a resource channel for Drive links are coming here."
    />
  )
}
