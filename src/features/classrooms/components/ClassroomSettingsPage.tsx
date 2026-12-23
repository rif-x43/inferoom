import type { ReactNode } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { ClassroomAvatarPicker } from '@/features/classrooms/components/ClassroomAvatarPicker'
import { ClassroomSettingsForm } from '@/features/classrooms/components/ClassroomSettingsForm'
import { DeleteClassroomDialog } from '@/features/classrooms/components/DeleteClassroomDialog'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { InvitePanel } from '@/features/invites/components/InvitePanel'
import { MembersList } from '@/features/members/components/MembersList'
import { isAdmin } from '@/lib/roles'

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

/** The creator and admins. Hidden from others in the UI; RLS enforces it on every write. */
export function ClassroomSettingsPage() {
  const classroom = useCurrentClassroom()

  if (!isAdmin(classroom.role)) {
    return (
      <ErrorState
        title="Admins only"
        message="Only classroom admins can change settings, invites and roles."
      />
    )
  }

  return (
    <div className="space-y-12">
      <PageHeader title="Settings" context={classroom.name} />

      <Section
        title="Invite people"
        description="Share the link in your class group, or show the QR in class."
      >
        <InvitePanel classroomId={classroom.id} />
      </Section>

      <Section
        title="Members"
        description="Moderators post announcements, routine and exam changes. Admins manage members and settings. Only the creator makes admins."
      >
        <MembersList classroomId={classroom.id} canManage />
      </Section>

      <Section title="Details" description="Shown to everyone in the classroom.">
        <ClassroomSettingsForm key={classroom.id} classroom={classroom} />
      </Section>

      <Section
        title="Picture"
        description="Shown in the sidebar, the switcher and the classroom list."
      >
        <ClassroomAvatarPicker classroom={classroom} />
      </Section>

      {classroom.role === 'creator' && (
        <Section title="Danger zone" description="Deleting removes the classroom for everyone.">
          <div className="rounded-2xl border border-destructive/30 p-3">
            <DeleteClassroomDialog classroom={classroom} />
          </div>
        </Section>
      )}
    </div>
  )
}
