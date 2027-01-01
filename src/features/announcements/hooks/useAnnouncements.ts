import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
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

export const pinnedAnnouncementsQuery = (classroomId: string, filter: AnnouncementFilter) =>
  queryOptions({
    queryKey: queryKeys.announcements.pinned(classroomId, filter),
    queryFn: () => fetchPinned(classroomId, filter),
  })

export const announcementPagesQuery = (classroomId: string, filter: AnnouncementFilter) =>
  infiniteQueryOptions({
    queryKey: queryKeys.announcements.list(classroomId, filter),
    queryFn: ({ pageParam }) => fetchPage(classroomId, filter, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last: Announcement[]) =>
      last.length < PAGE_SIZE ? undefined : (last.at(-1)?.created_at ?? undefined),
  })

/** A category opens with its posts from the full list on this device, then refreshes. */
export function usePinnedAnnouncements(classroomId: string, filter: AnnouncementFilter) {
  const queryClient = useQueryClient()
  return useQuery({
    ...pinnedAnnouncementsQuery(classroomId, filter),
    initialData: () =>
      queryClient
        .getQueryData(pinnedAnnouncementsQuery(classroomId, 'all').queryKey)
        ?.filter((a) => a.category === filter),
    initialDataUpdatedAt: 0,
  })
}

/** Unpinned posts, newest first; fetchNextPage loads the next 20 older ones. */
export function useAnnouncementPages(classroomId: string, filter: AnnouncementFilter) {
  const queryClient = useQueryClient()
  return useInfiniteQuery({
    ...announcementPagesQuery(classroomId, filter),
    initialData: () => {
      const all = queryClient.getQueryData(announcementPagesQuery(classroomId, 'all').queryKey)
      if (!all) return undefined
      const posts = all.pages.flat().filter((a) => a.category === filter)
      // None among the newest doesn't mean none at all, unless those are all there is.
      const complete = (all.pages.at(-1)?.length ?? 0) < PAGE_SIZE
      return posts.length > 0 || complete ? { pages: [posts], pageParams: [null] } : undefined
    },
    initialDataUpdatedAt: 0,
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
