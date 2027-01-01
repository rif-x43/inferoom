import { keepPreviousData, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  fetchCalendarRange,
  type CalendarRow,
  type SectionFilter,
} from '@/features/calendar/api/calendar'
import { toOccurrences } from '@/features/calendar/model'
import { queryKeys } from '@/lib/queryKeys'

/** The latest saved range that reaches `from`: on a new day, yesterday's. */
function savedAround(
  queryClient: QueryClient,
  classroomIds: readonly string[],
  from: string,
  filter: SectionFilter,
) {
  const [root, ids] = queryKeys.calendar.range(classroomIds, from, from, filter)
  return queryClient
    .getQueriesData<CalendarRow[]>({ queryKey: [root, ids] })
    .filter(([key, rows]) => {
      const [, , start, end, by] = key as ReturnType<typeof queryKeys.calendar.range>
      return rows !== undefined && by === filter && start <= from && end >= from
    })
    .sort(([a], [b]) => String(b[2]).localeCompare(String(a[2])))[0]?.[1]
}

/**
 * Occurrences for local dates from..to (inclusive), at most 62 days. With `openWithSaved`, a
 * range never loaded before opens with whatever an older one knows about it, then refreshes.
 */
export function useCalendarRange(
  classroomIds: readonly string[],
  from: string,
  to: string,
  filter: SectionFilter,
  { openWithSaved = false } = {},
) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: queryKeys.calendar.range(classroomIds, from, to, filter),
    queryFn: () => fetchCalendarRange(classroomIds, from, to, filter),
    select: toOccurrences,
    enabled: classroomIds.length > 0,
    // Paging between weeks keeps the old week on screen instead of a skeleton.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    initialData: () =>
      openWithSaved ? savedAround(queryClient, classroomIds, from, filter) : undefined,
    initialDataUpdatedAt: 0,
  })
}
