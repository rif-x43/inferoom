import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import { addDays } from '@/lib/time'

/** My next two weeks: one request, shared by the dashboard and the sidebar's artwork. */
export function useDashboardRange(classroomId: string | undefined, today: string) {
  return useCalendarRange(classroomId ? [classroomId] : [], today, addDays(today, 13), 'mine', {
    openWithSaved: true,
  })
}
