import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createClassroom,
  deleteClassroom,
  fetchMyClassrooms,
  fetchMySections,
  updateClassroom,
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
