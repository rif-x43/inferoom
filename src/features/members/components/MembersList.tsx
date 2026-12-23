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
import type { Member } from '@/features/members/api/members'
import { useMembers, useRemoveMember, useSetMemberRole } from '@/features/members/hooks/useMembers'
import { errorMessage } from '@/lib/errors'
import { classroomRoles, roleLabel, roleRank, type ClassroomRole } from '@/lib/roles'

type MembersListProps = { classroomId: string; canManage: boolean }

export function MembersList({ classroomId, canManage }: MembersListProps) {
  const members = useMembers(classroomId)
  const [query, setQuery] = useState('')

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

  if (members.isError) {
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
              canManage={canManage}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

type MemberRowProps = { classroomId: string; member: Member; canManage: boolean }

function MemberRow({ classroomId, member, canManage }: MemberRowProps) {
  const user = useUser()
  const isSelf = member.user_id === user.id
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

  const otherRoles = classroomRoles.filter((r) => r !== member.role)

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <UserAvatar userId={member.user_id} name={name} src={member.profile.avatar_url} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {name}
          {isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
        </p>
      </div>
      {member.role !== 'member' && (
        <Badge variant={member.role === 'admin' ? 'default' : 'secondary'} className="rounded-full">
          {roleLabel[member.role]}
        </Badge>
      )}

      {canManage && !isSelf && (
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
