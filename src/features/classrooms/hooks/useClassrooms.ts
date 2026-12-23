import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createClassroom,
  deleteClassroom,
  CLASSROOM_AVATAR_URL_SECONDS,
  fetchClassroomAvatarUrls,
  fetchMyClassrooms,
  fetchMySections,
  setClassroomAvatar,
  updateClassroom,
  type ClassroomAvatarChoice,
  type ClassroomInput,
  type MyClassroom,
} from '@/features/classrooms/api/classrooms'
import { useUser } from '@/features/auth/hooks/useAuth'
import { queryKeys } from '@/lib/queryKeys'

/** One request powers the dashboard, the sidebar list and each classroom's header + role. */
export function useMyClassrooms() {
  return useQuery({ queryKey: queryKeys.classrooms.mine(), queryFn: fetchMyClassrooms })
}

export function useMySections() {
  const user = useUser()
  return useQuery({
    queryKey: queryKeys.classrooms.mySections(),
    queryFn: () => fetchMySections(user.id),
  })
}

export function useClassroom(classroomId: string) {
  return useQuery({
    queryKey: queryKeys.classrooms.mine(),
    queryFn: fetchMyClassrooms,
    select: (list: MyClassroom[]) => list.find((c) => c.id === classroomId) ?? null,
  })
}

export function useCreateClassroom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createClassroom,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.mine() }),
  })
}

export function useUpdateClassroom(classroomId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ClassroomInput) => updateClassroom(classroomId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.mine() }),
  })
}

/**
 * Signed URLs for every classroom photo I can see, in one request shared by every avatar on
 * screen (they all use this key). Refreshed well before the URLs expire.
 */
export function useClassroomAvatarUrls() {
  const { data: classrooms } = useMyClassrooms()
  const paths = [
    ...new Set(classrooms?.flatMap((c) => (c.avatar_path ? [c.avatar_path] : [])) ?? []),
  ].sort()
  return useQuery({
    queryKey: queryKeys.classrooms.avatarUrls(paths),
    queryFn: () => fetchClassroomAvatarUrls(paths),
    enabled: paths.length > 0,
    staleTime: (CLASSROOM_AVATAR_URL_SECONDS - 10 * 60) * 1000,
    // Signed URLs expire; a saved copy would be dead by the next visit.
    meta: { persist: false },
  })
}

export function useSetClassroomAvatar(classroom: MyClassroom) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (choice: ClassroomAvatarChoice) => setClassroomAvatar(classroom, choice),
    onSuccess: async () => {
      // A replaced photo keeps its path: drop the old signed URLs so the new file loads.
      queryClient.removeQueries({ queryKey: ['classroom-avatars'] })
      await queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.mine() })
    },
  })
}

export function useDeleteClassroom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteClassroom,
    onSuccess: (_data, classroomId) => {
      queryClient.setQueryData<MyClassroom[]>(queryKeys.classrooms.mine(), (list) =>
        list?.filter((c) => c.id !== classroomId),
      )
      queryClient.removeQueries({ queryKey: ['classrooms', classroomId] })
    },
  })
}
