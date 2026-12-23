import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchCalendarRange, type SectionFilter } from '@/features/calendar/api/calendar'
import { toOccurrences } from '@/features/calendar/model'
import { queryKeys } from '@/lib/queryKeys'

/** Occurrences for local dates from..to (inclusive), at most 62 days. */
export function useCalendarRange(
  classroomIds: readonly string[],
  from: string,
  to: string,
  filter: SectionFilter,
) {
  return useQuery({
    queryKey: queryKeys.calendar.range(classroomIds, from, to, filter),
    queryFn: () => fetchCalendarRange(classroomIds, from, to, filter),
    select: toOccurrences,
    enabled: classroomIds.length > 0,
    // Paging between weeks keeps the old week on screen instead of a skeleton.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
