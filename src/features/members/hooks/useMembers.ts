import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { fetchMembers, removeMember, setMemberRole } from '@/features/members/api/members'
import { queryKeys } from '@/lib/queryKeys'
import type { ClassroomRole } from '@/lib/roles'

export const membersQuery = (classroomId: string) =>
  queryOptions({
    queryKey: queryKeys.classrooms.members(classroomId),
    queryFn: () => fetchMembers(classroomId),
  })

export function useMembers(classroomId: string) {
  return useQuery(membersQuery(classroomId))
}

export function useSetMemberRole(classroomId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: ClassroomRole }) =>
      setMemberRole(classroomId, userId, role),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.members(classroomId) }),
        // Your own role may have changed.
        queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.mine() }),
      ]),
  })
}

export function useRemoveMember(classroomId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => removeMember(classroomId, userId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.members(classroomId) }),
  })
}

export function useLeaveClassroom(classroomId: string, userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => removeMember(classroomId, userId),
    onSuccess: () => {
      queryClient.setQueryData<MyClassroom[]>(queryKeys.classrooms.mine(), (list) =>
        list?.filter((c) => c.id !== classroomId),
      )
      queryClient.removeQueries({ queryKey: ['classrooms', classroomId] })
    },
  })
}
