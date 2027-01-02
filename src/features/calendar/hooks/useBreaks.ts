import { useQuery } from '@tanstack/react-query'
import { fetchBreaks } from '@/features/calendar/api/calendar'
import { queryKeys } from '@/lib/queryKeys'

/** The classroom's breaks, oldest first. */
export function useBreaks(classroomId: string, timezone: string) {
  return useQuery({
    queryKey: queryKeys.breaks.classroom(classroomId),
    queryFn: () => fetchBreaks(classroomId, timezone),
  })
}
