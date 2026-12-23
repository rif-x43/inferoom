import { useQuery } from '@tanstack/react-query'
import { AVATAR_URL_SECONDS, fetchAvatarUrls } from '@/features/profile/api/profile'
import { queryKeys } from '@/lib/queryKeys'

/** Signed URLs for uploaded avatars, saved on the device and refreshed well before they expire. */
export function useAvatarUrls(paths: readonly (string | null | undefined)[]) {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))].sort()
  return useQuery({
    queryKey: queryKeys.avatars.urls(wanted),
    queryFn: () => fetchAvatarUrls(wanted),
    enabled: wanted.length > 0,
    // Half the URL's life: a saved copy is still valid when the app opens again.
    staleTime: (AVATAR_URL_SECONDS / 2) * 1000,
  })
}

/**
 * An uploaded avatar wins; else the Google photo; else null (initials). undefined while the
 * upload's URL is still loading: never the Google photo first, then a swap.
 */
export function avatarSrc(
  profile: { avatar_path: string | null; avatar_url: string | null },
  urls: Partial<Record<string, string>> | undefined,
): string | null | undefined {
  return profile.avatar_path ? urls?.[profile.avatar_path] : profile.avatar_url
}
