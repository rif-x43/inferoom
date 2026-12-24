import { useQuery } from '@tanstack/react-query'
import { useUser } from '@/features/auth/hooks/useAuth'
import {
  fetchAdminClassrooms,
  fetchAdminDaily,
  fetchAdminOverview,
  fetchIsPlatformAdmin,
} from '@/features/admin/api/admin'
import { queryKeys } from '@/lib/queryKeys'

/** Only decides whether the Admin link shows; the stats RPCs check again in the database. */
export function useIsPlatformAdmin() {
  const user = useUser()
  return useQuery({
    queryKey: queryKeys.admin.isAdmin(user.id),
    queryFn: () => fetchIsPlatformAdmin(user.id),
    staleTime: 60 * 60_000,
  })
}

/** The stats RPCs run only once the page knows I'm an admin, so others never call them. */
const STATS_STALE = 5 * 60_000

export function useAdminOverview(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.admin.overview(),
    queryFn: fetchAdminOverview,
    enabled,
    staleTime: STATS_STALE,
  })
}

export function useAdminDaily(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.admin.daily(),
    queryFn: fetchAdminDaily,
    enabled,
    staleTime: STATS_STALE,
  })
}

export function useAdminClassrooms(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.admin.classrooms(),
    queryFn: fetchAdminClassrooms,
    enabled,
    staleTime: STATS_STALE,
  })
}
