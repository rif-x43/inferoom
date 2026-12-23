import type { ReactNode } from 'react'
import { RoleBadge } from '@/components/RoleBadge'
import { UserAvatar } from '@/components/UserAvatar'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { ClassroomRole } from '@/lib/roles'
import { formatDate } from '@/lib/time'

export type MemberProfile = {
  userId: string
  name: string
  /** null = no photo, undefined = its URL is still loading. */
  avatarUrl: string | null | undefined
  bio: string | null
  role: ClassroomRole
  /** 'Section A' or 'Lab group A1'. */
  sectionLabel: string | null
  /** 'YYYY-MM-DD' */
  joinedOn: string
  /** Only present when the viewer is an admin or moderator of this classroom. */
  studentId?: string | null
}

type MemberSheetProps = {
  member: MemberProfile | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Admin actions (promote, remove) when the viewer may use them. */
  actions?: ReactNode
}

/** The one place a member's profile shows: members list, chat, announcements. */
export function MemberSheet({ member, open, onOpenChange, actions }: MemberSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        {member && (
          <div className="space-y-6">
            <SheetHeader className="flex items-center gap-4 space-y-0">
              <UserAvatar
                userId={member.userId}
                name={member.name}
                src={member.avatarUrl}
                size="xl"
              />
              <div className="min-w-0 space-y-1">
                <SheetTitle className="truncate">{member.name}</SheetTitle>
                <RoleBadge role={member.role} />
              </div>
            </SheetHeader>
            <SheetDescription className={member.bio ? 'text-base text-foreground' : 'sr-only'}>
              {member.bio ?? `Profile of ${member.name}`}
            </SheetDescription>
            <dl className="divide-y border-y text-sm">
              <Detail term="Section" value={member.sectionLabel ?? 'Whole batch'} />
              <Detail term="Joined" value={formatDate(member.joinedOn)} />
              {member.studentId !== undefined && (
                <Detail
                  term="Student ID"
                  value={member.studentId ?? 'Not added'}
                  note="Only admins and moderators see this."
                />
              )}
            </dl>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Detail({ term, value, note }: { term: string; value: string; note?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="text-right">
        {value}
        {note && <span className="block text-xs text-faint">{note}</span>}
      </dd>
    </div>
  )
}
