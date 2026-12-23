import { useQuery } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'
import { fetchLatestAt } from '@/features/announcements/api/announcements'
import { queryKeys } from '@/lib/queryKeys'

// "Seen" lives on this device until announcement_reads exists: the created_at of the newest
// post that was on screen when the Announcements page was last open.
const storageKey = (classroomId: string) => `inferoom:announcements-seen:${classroomId}`
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab opening Announcements clears the dot here too.
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readSeen(classroomId: string) {
  try {
    return localStorage.getItem(storageKey(classroomId))
  } catch {
    return null
  }
}

/** The newest post's time; checked on focus and every 5 minutes while the app is open. */
function useLatestAnnouncementAt(classroomId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.announcements.latest(classroomId ?? ''),
    queryFn: () => fetchLatestAt(classroomId ?? ''),
    enabled: classroomId !== undefined,
    refetchOnWindowFocus: true,
    refetchInterval: 5 * 60_000,
  })
}

/** True when a post newer than the last one seen on this device is waiting. */
export function useHasUnreadAnnouncements(classroomId: string | undefined) {
  const latest = useLatestAnnouncementAt(classroomId)
  const seen = useSyncExternalStore(subscribe, () =>
    classroomId === undefined ? null : readSeen(classroomId),
  )
  const latestAt = latest.data
  if (!latestAt) return false
  return seen === null || Date.parse(latestAt) > Date.parse(seen)
}

/** Call on the Announcements page: everything up to the newest post counts as seen. */
export function useMarkAnnouncementsSeen(classroomId: string) {
  const latestAt = useLatestAnnouncementAt(classroomId).data
  useEffect(() => {
    if (!latestAt) return
    const seen = readSeen(classroomId)
    if (seen !== null && Date.parse(seen) >= Date.parse(latestAt)) return
    try {
      localStorage.setItem(storageKey(classroomId), latestAt)
    } catch {
      return
    }
    for (const listener of listeners) listener()
  }, [classroomId, latestAt])
}
