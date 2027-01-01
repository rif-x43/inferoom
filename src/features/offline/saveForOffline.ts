import type { QueryClient } from '@tanstack/react-query'
import {
  announcementPagesQuery,
  pinnedAnnouncementsQuery,
} from '@/features/announcements/hooks/useAnnouncements'
import { calendarRangeQuery } from '@/features/calendar/hooks/useCalendarRange'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { mySectionsQuery } from '@/features/classrooms/hooks/useClassrooms'
import { activeInviteQuery } from '@/features/invites/hooks/useInvites'
import { membersQuery } from '@/features/members/hooks/useMembers'
import { studentIdQuery } from '@/features/profile/hooks/useMyProfile'
import { mySectionQuery, scheduleQuery } from '@/features/routine/hooks/useSchedule'
import { queryKeys } from '@/lib/queryKeys'
import { isAdmin } from '@/lib/roles'
import { addMonths, monthGridDates, zonedToday } from '@/lib/time'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** What fails to load now is tried again at the next round. */
const quietly = (loading: Promise<unknown>) => loading.catch(() => undefined)

/**
 * Downloads what each page of these classrooms opens with, so they all work offline, opened
 * before or not. Skips whatever is still fresh. The first classroom (the one in use) is kept
 * the most up to date.
 */
export async function saveForOffline(
  queryClient: QueryClient,
  classrooms: readonly MyClassroom[],
  userId: string,
) {
  for (const [i, classroom] of classrooms.entries()) {
    await saveClassroom(queryClient, classroom, userId, i === 0 ? 30 * MINUTE : 180 * MINUTE)
  }
  await Promise.all([
    quietly(queryClient.query({ ...mySectionsQuery(userId), staleTime: DAY })),
    quietly(queryClient.query({ ...studentIdQuery(userId), staleTime: DAY })),
  ])
}

async function saveClassroom(
  queryClient: QueryClient,
  { id, role }: MyClassroom,
  userId: string,
  staleTime: number,
) {
  await Promise.all([
    quietly(queryClient.query({ ...scheduleQuery(id), staleTime })),
    quietly(queryClient.query({ ...mySectionQuery(id, userId), staleTime })),
  ])
  const schedule = queryClient.getQueryData(scheduleQuery(id).queryKey)
  if (!schedule) return

  // Everyone's classes for this month and the next: the dashboard, the routine and every
  // calendar filter can open from these (see savedRows).
  const month = zonedToday(schedule.timezone).date.slice(0, 7)
  const calendar = (m: string) => {
    const dates = monthGridDates(m, schedule.week_start)
    return calendarRangeQuery([id], dates[0] ?? `${m}-01`, dates.at(-1) ?? `${m}-28`, 'all')
  }
  const thisMonth = calendar(month)
  await Promise.all([
    quietly(queryClient.query({ ...thisMonth, staleTime })),
    quietly(queryClient.query({ ...pinnedAnnouncementsQuery(id, 'all'), staleTime })),
    quietly(queryClient.infiniteQuery({ ...announcementPagesQuery(id, 'all'), staleTime })),
  ])
  await Promise.all([
    quietly(queryClient.query({ ...calendar(addMonths(month, 1)), staleTime: DAY })),
    quietly(queryClient.query({ ...membersQuery(id), staleTime: DAY })),
    isAdmin(role) && quietly(queryClient.query({ ...activeInviteQuery(id), staleTime: DAY })),
  ])

  // Every day and week looked at is its own range; once there's a newer copy, drop the old ones.
  const yesterday = Date.now() - DAY
  if ((queryClient.getQueryState(thisMonth.queryKey)?.dataUpdatedAt ?? 0) > yesterday) {
    queryClient.removeQueries({
      queryKey: queryKeys.calendar.all,
      type: 'inactive',
      predicate: ({ queryKey, state }) => queryKey[1] === id && state.dataUpdatedAt < yesterday,
    })
  }
}
