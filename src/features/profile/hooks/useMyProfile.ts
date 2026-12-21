import { useQuery } from '@tanstack/react-query'
import { useUser } from '@/features/auth/hooks/useAuth'
import { fetchProfile } from '@/features/profile/api/profile'
import { queryKeys } from '@/lib/queryKeys'

export function useMyProfile() {
  const user = useUser()
  return useQuery({
    queryKey: queryKeys.profile(user.id),
    queryFn: () => fetchProfile(user.id),
    staleTime: 10 * 60_000,
  })
}
