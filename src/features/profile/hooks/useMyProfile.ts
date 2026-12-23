import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUser } from '@/features/auth/hooks/useAuth'
import { fetchProfile, updateFullName } from '@/features/profile/api/profile'
import { queryKeys } from '@/lib/queryKeys'

export function useMyProfile() {
  const user = useUser()
  return useQuery({
    queryKey: queryKeys.profile(user.id),
    queryFn: () => fetchProfile(user.id),
    staleTime: 10 * 60_000,
  })
}

export function useUpdateFullName() {
  const user = useUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (fullName: string) => updateFullName(user.id, fullName),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.profile(user.id) }),
  })
}
