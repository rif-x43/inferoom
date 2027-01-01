import {
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import {
  fetchCalendarRange,
  type CalendarRow,
  type SectionFilter,
} from '@/features/calendar/api/calendar'
import { toOccurrences } from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { visibleSections } from '@/features/routine/model'
import { queryKeys } from '@/lib/queryKeys'

export const calendarRangeQuery = (
  classroomIds: readonly string[],
  from: string,
  to: string,
  filter: SectionFilter,
) =>
  queryOptions({
    queryKey: queryKeys.calendar.range(classroomIds, from, to, filter),
    queryFn: () => fetchCalendarRange(classroomIds, from, to, filter),
    staleTime: 60_000,
  })

/** What a section filter shows, as the database decides it; null when this device can't tell. */
function savedScope(queryClient: QueryClient, classroomId: string, filter: SectionFilter) {
  if (filter === 'all') return () => true
  const schedule = queryClient.getQueryData<Schedule>(queryKeys.classrooms.schedule(classroomId))
  const section =
    filter === 'mine'
      ? queryClient.getQueryData<string | null>(queryKeys.classrooms.mySection(classroomId))
      : filter
  if (!schedule || section === undefined) return null
  const visible = visibleSections(schedule.sections, section ? [section] : [])
  return (row: CalendarRow) => row.section_id === null || visible.has(row.section_id)
}

/**
 * One classroom's rows for these dates, taken from a wider or equal range already on this device.
 * `partial` also takes one that ends too early: on a new day, yesterday's.
 */
function savedRows(
  queryClient: QueryClient,
  classroomId: string,
  from: string,
  to: string,
  filter: SectionFilter,
  partial: boolean,
) {
  const inScope = savedScope(queryClient, classroomId, filter)
  const best = queryClient
    .getQueryCache()
    .findAll({ queryKey: queryKeys.calendar.all })
    .flatMap(({ queryKey, state }) => {
      const [, ids, start, end, by] = queryKey as ReturnType<typeof queryKeys.calendar.range>
      const rows = state.data as CalendarRow[] | undefined
      const fits =
        ids.split(',').includes(classroomId) && start <= from && end >= (partial ? from : to)
      // Never loaded itself (updated at 0): it was filled from another range, maybe in part.
      if (!rows || !state.dataUpdatedAt || !fits) return []
      if (by !== filter && (by !== 'all' || !inScope)) return []
      return [{ rows, by, until: end < to ? end : to, updatedAt: state.dataUpdatedAt }]
    })
    .sort((a, b) => b.until.localeCompare(a.until) || b.updatedAt - a.updatedAt)[0]
  return best?.rows.filter(
    (row) =>
      row.classroom_id === classroomId &&
      row.local_date >= from &&
      row.local_date <= to &&
      (best.by === filter || inScope?.(row)),
  )
}

/**
 * Occurrences for local dates from..to (inclusive), at most 62 days. Opens with what this device
 * already knows about those dates, then refreshes. `partial` accepts only the first part of them.
 */
export function useCalendarRange(
  classroomIds: readonly string[],
  from: string,
  to: string,
  filter: SectionFilter,
  { partial = false } = {},
) {
  const queryClient = useQueryClient()
  return useQuery({
    ...calendarRangeQuery(classroomIds, from, to, filter),
    select: toOccurrences,
    enabled: classroomIds.length > 0,
    // Paging between weeks keeps the old week on screen instead of a skeleton.
    placeholderData: keepPreviousData,
    initialData: () => {
      const saved = classroomIds.map((id) => savedRows(queryClient, id, from, to, filter, partial))
      const known = saved.filter((rows) => rows !== undefined)
      return known.length > 0 && known.length === saved.length ? known.flat() : undefined
    },
    initialDataUpdatedAt: 0,
  })
}
