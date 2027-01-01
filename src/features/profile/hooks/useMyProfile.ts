import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUser } from '@/features/auth/hooks/useAuth'
import {
  fetchProfile,
  fetchStudentId,
  removeAvatar,
  setStudentId,
  updateFullName,
  updateProfile,
  uploadAvatar,
  type ProfileInput,
} from '@/features/profile/api/profile'
import { queryKeys } from '@/lib/queryKeys'

export function useMyProfile() {
  const user = useUser()
  return useQuery({
    queryKey: queryKeys.profile(user.id),
    queryFn: () => fetchProfile(user.id),
    staleTime: 10 * 60_000,
  })
}

export const studentIdQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.studentId(userId),
    queryFn: () => fetchStudentId(userId),
    staleTime: 10 * 60_000,
  })

export function useStudentId(userId: string, enabled = true) {
  return useQuery({ ...studentIdQuery(userId), enabled })
}

/** Profile edits refetch my profile, member lists (names, bios) and avatar URLs. */
function useProfileMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<void>) {
  const user = useUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.profile(user.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.avatars.all }),
      ]),
  })
}

export function useUpdateProfile() {
  const user = useUser()
  return useProfileMutation((input: ProfileInput) => updateProfile(user.id, input))
}

export function useUploadAvatar() {
  const user = useUser()
  return useProfileMutation((file: Blob) => uploadAvatar(user.id, file))
}

export function useRemoveAvatar() {
  const user = useUser()
  return useProfileMutation(() => removeAvatar(user.id))
}

export function useSetStudentId() {
  const user = useUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (studentId: string | null) => setStudentId(user.id, studentId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.studentId(user.id) }),
  })
}

/** Onboarding's name step; /me edits the name together with the bio. */
export function useUpdateFullName() {
  const user = useUser()
  return useProfileMutation((fullName: string) => updateFullName(user.id, fullName))
}
