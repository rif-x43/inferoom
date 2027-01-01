import { MoreHorizontal, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/UserAvatar'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/features/auth/hooks/useAuth'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { MemberSheet } from '@/features/members/components/MemberSheet'
import { avatarSrc, useAvatarUrls } from '@/features/profile/hooks/useAvatarUrls'
import { useStudentId } from '@/features/profile/hooks/useMyProfile'
import { useSchedule } from '@/features/routine/hooks/useSchedule'
import { sectionLabel } from '@/features/routine/model'
import type { Member } from '@/features/members/api/members'
import { useMembers, useRemoveMember, useSetMemberRole } from '@/features/members/hooks/useMembers'
import { errorMessage } from '@/lib/errors'
import {
  assignableRoles,
  canManageMember,
  canModerate,
  isAdmin,
  roleLabel,
  roleRank,
  type ClassroomRole,
} from '@/lib/roles'

type MembersListProps = { classroomId: string; canManage: boolean }

export function MembersList({ classroomId, canManage }: MembersListProps) {
  const members = useMembers(classroomId)
  const [query, setQuery] = useState('')
  const [opened, setOpened] = useState<{ open: boolean; member: Member | null }>({
    open: false,
    member: null,
  })
  const avatars = useAvatarUrls((members.data ?? []).map((m) => m.profile.avatar_path))

  const sorted = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return (members.data ?? [])
      .filter((m) => !needle || m.profile.full_name.toLowerCase().includes(needle))
      .sort(
        (a, b) =>
          roleRank[a.role] - roleRank[b.role] ||
          a.profile.full_name.localeCompare(b.profile.full_name),
      )
  }, [members.data, query])

  if (members.isPending) {
    return (
      <div className="space-y-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-2xl" />
        ))}
      </div>
    )
  }

  if (members.isLoadingError) {
    return (
      <ErrorState
        title="Couldn't load members"
        message={errorMessage(members.error)}
        onRetry={() => void members.refetch()}
      />
    )
  }

  return (
    <div className="space-y-3">
      {members.data.length > 8 && (
        <div className="relative">
          <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search members"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
            }}
            className="h-11 rounded-full pl-10"
          />
        </div>
      )}

      {sorted.length === 0 ? (
        <EmptyState title="No matches" message={`Nobody here matches "${query}".`} />
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {sorted.map((member) => (
            <MemberRow
              key={member.user_id}
              classroomId={classroomId}
              member={member}
              src={avatarSrc(member.profile, avatars.data)}
              canManage={canManage}
              onOpen={() => {
                setOpened({ open: true, member })
              }}
            />
          ))}
        </ul>
      )}
      <MemberProfileSheet
        classroomId={classroomId}
        member={opened.member}
        src={opened.member ? avatarSrc(opened.member.profile, avatars.data) : null}
        open={opened.open}
        onOpenChange={(open) => {
          setOpened((o) => ({ ...o, open }))
        }}
      />
    </div>
  )
}

/** Fills the shared MemberSheet: section name, and the student ID for admins and moderators. */
function MemberProfileSheet({
  classroomId,
  member,
  src,
  open,
  onOpenChange,
}: {
  classroomId: string
  member: Member | null
  src: string | null | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const classroom = useCurrentClassroom()
  const moderator = canModerate(classroom.role)
  const schedule = useSchedule(classroomId)
  const studentId = useStudentId(member?.user_id ?? '', moderator && open && member !== null)
  const section = schedule.data?.sections.find((s) => s.id === member?.section_id)

  return (
    <MemberSheet
      open={open}
      onOpenChange={onOpenChange}
      member={
        member && {
          userId: member.user_id,
          name: member.profile.full_name,
          avatarUrl: src,
          bio: member.profile.bio,
          role: member.role,
          sectionLabel: section ? sectionLabel(section) : null,
          joinedOn: member.joined_at.slice(0, 10),
          studentId: moderator ? (studentId.data ?? null) : undefined,
        }
      }
    />
  )
}

type MemberRowProps = {
  classroomId: string
  member: Member
  src: string | null | undefined
  canManage: boolean
  onOpen: () => void
}

function MemberRow({ classroomId, member, src, canManage, onOpen }: MemberRowProps) {
  const user = useUser()
  const classroom = useCurrentClassroom()
  const isSelf = member.user_id === user.id
  // Only roles below your own: admins manage moderators and members, the creator also admins.
  const manageable = canManage && !isSelf && canManageMember(classroom.role, member.role)
  const setRole = useSetMemberRole(classroomId)
  const remove = useRemoveMember(classroomId)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const name = member.profile.full_name

  function changeRole(role: ClassroomRole) {
    setRole.mutate(
      { userId: member.user_id, role },
      {
        onSuccess: () => toast.success(`${name} is now ${roleLabel[role].toLowerCase()}`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  const otherRoles = assignableRoles(classroom.role, member.role)

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md text-left"
        aria-label={`View ${name}'s profile`}
      >
        <UserAvatar userId={member.user_id} name={name} src={src} size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-pretty">
            {name}
            {isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
          </span>
          {member.profile.bio && (
            <span className="block text-xs text-pretty text-muted-foreground">
              {member.profile.bio}
            </span>
          )}
        </span>
      </button>
      {member.role !== 'member' && (
        <Badge variant={isAdmin(member.role) ? 'default' : 'secondary'} className="rounded-full">
          {roleLabel[member.role]}
        </Badge>
      )}

      {manageable && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={`Manage ${name}`}
                disabled={setRole.isPending || remove.isPending}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {otherRoles.map((role) => (
                <DropdownMenuItem
                  key={role}
                  onSelect={() => {
                    changeRole(role)
                  }}
                >
                  Make {roleLabel[role].toLowerCase()}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => {
                  setConfirmRemove(true)
                }}
              >
                Remove from classroom
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
            <AlertDialogContent className="rounded-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  They lose access right away. They can rejoin only with a valid invite.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => {
                    remove.mutate(member.user_id, {
                      onSuccess: () => toast.success(`${name} was removed`),
                      onError: (error) => toast.error(errorMessage(error)),
                    })
                  }}
                >
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </li>
  )
}
