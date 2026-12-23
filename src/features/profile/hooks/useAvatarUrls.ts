import { useQuery } from '@tanstack/react-query'
import { AVATAR_URL_SECONDS, fetchAvatarUrls } from '@/features/profile/api/profile'
import { queryKeys } from '@/lib/queryKeys'

/** Signed URLs for uploaded avatars, refreshed well before they expire. */
export function useAvatarUrls(paths: readonly (string | null | undefined)[]) {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))].sort()
  return useQuery({
    queryKey: queryKeys.avatars.urls(wanted),
    queryFn: () => fetchAvatarUrls(wanted),
    enabled: wanted.length > 0,
    staleTime: (AVATAR_URL_SECONDS - 10 * 60) * 1000,
  })
}

/** An uploaded avatar wins; else the Google photo; else null (initials). */
export function avatarSrc(
  profile: { avatar_path: string | null; avatar_url: string | null },
  urls: Map<string, string> | undefined,
) {
  return (profile.avatar_path && urls?.get(profile.avatar_path)) ?? profile.avatar_url
}
