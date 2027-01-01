import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchActiveInvite,
  inviteMembership,
  joinClassroom,
  previewInvite,
  regenerateInvite,
  revokeInvite,
  type InviteOptions,
} from '@/features/invites/api/invites'
import { queryKeys } from '@/lib/queryKeys'

export const activeInviteQuery = (classroomId: string) =>
  queryOptions({
    queryKey: queryKeys.classrooms.invite(classroomId),
    queryFn: () => fetchActiveInvite(classroomId),
  })

export function useActiveInvite(classroomId: string) {
  return useQuery(activeInviteQuery(classroomId))
}

export function useRegenerateInvite(classroomId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (options: InviteOptions) => regenerateInvite(classroomId, options),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.invite(classroomId) }),
  })
}

export function useRevokeInvite(classroomId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: revokeInvite,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.invite(classroomId) }),
  })
}

export function useInvitePreview(code: string) {
  return useQuery({
    queryKey: queryKeys.invitePreview(code),
    queryFn: () => previewInvite(code),
  })
}

/** Signed in only: whether I'm already in the classroom this code opens. */
export function useInviteMembership(code: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.inviteMembership(code),
    queryFn: () => inviteMembership(code),
    enabled,
  })
}

export function useJoinClassroom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: joinClassroom,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.mine() }),
  })
}
