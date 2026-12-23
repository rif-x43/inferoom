import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchPage,
  fetchPinned,
  PAGE_SIZE,
  setPinned,
  updateAnnouncement,
  type Announcement,
  type AnnouncementFilter,
  type AnnouncementInput,
} from '@/features/announcements/api/announcements'
import { queryKeys } from '@/lib/queryKeys'

export function usePinnedAnnouncements(classroomId: string, filter: AnnouncementFilter) {
  return useQuery({
    queryKey: queryKeys.announcements.pinned(classroomId, filter),
    queryFn: () => fetchPinned(classroomId, filter),
  })
}

/** Unpinned posts, newest first; fetchNextPage loads the next 20 older ones. */
export function useAnnouncementPages(classroomId: string, filter: AnnouncementFilter) {
  return useInfiniteQuery({
    queryKey: queryKeys.announcements.list(classroomId, filter),
    queryFn: ({ pageParam }) => fetchPage(classroomId, filter, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last: Announcement[]) =>
      last.length < PAGE_SIZE ? undefined : (last.at(-1)?.created_at ?? undefined),
  })
}

/** Every write refetches this classroom's announcements: pins move posts between the two lists. */
function useAnnouncementMutation<TVariables>(
  classroomId: string,
  mutationFn: (variables: TVariables) => Promise<void>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.announcements.classroom(classroomId) }),
  })
}

export function useSaveAnnouncement(classroomId: string) {
  return useAnnouncementMutation(
    classroomId,
    ({ existing, input }: { existing?: Announcement; input: AnnouncementInput }) =>
      existing
        ? updateAnnouncement(existing.id, input, existing.pinned_at)
        : createAnnouncement(classroomId, input),
  )
}

export function usePinAnnouncement(classroomId: string) {
  return useAnnouncementMutation(classroomId, ({ id, pinned }: { id: string; pinned: boolean }) =>
    setPinned(id, pinned),
  )
}

export function useDeleteAnnouncement(classroomId: string) {
  return useAnnouncementMutation(classroomId, deleteAnnouncement)
}
