import { onlineManager, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useUser } from '@/features/auth/hooks/useAuth'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'

/** The page on screen loads first. */
const START_DELAY = 1_500
const CHECK_EVERY = 10 * 60_000

/**
 * Keeps every classroom's pages saved on the device while the app is in use, so going offline
 * never leaves one empty. `firstId` is the classroom to save first.
 */
export function useSaveForOffline(
  classrooms: readonly MyClassroom[] | undefined,
  firstId: string | undefined,
) {
  const queryClient = useQueryClient()
  const userId = useUser().id

  useEffect(() => {
    if (!classrooms?.length) return
    const ordered = [...classrooms].sort(
      (a, b) => Number(b.id === firstId) - Number(a.id === firstId),
    )
    const save = () => {
      if (document.visibilityState !== 'visible' || !onlineManager.isOnline()) return
      void import('@/features/offline/saveForOffline')
        .then((m) => m.saveForOffline(queryClient, ordered, userId))
        // The file may be gone after a deploy; the next version saves again.
        .catch(() => undefined)
    }
    const start = setTimeout(save, START_DELAY)
    const repeat = setInterval(save, CHECK_EVERY)
    document.addEventListener('visibilitychange', save)
    const unsubscribe = onlineManager.subscribe(save)
    return () => {
      clearTimeout(start)
      clearInterval(repeat)
      document.removeEventListener('visibilitychange', save)
      unsubscribe()
    }
  }, [queryClient, classrooms, firstId, userId])
}
