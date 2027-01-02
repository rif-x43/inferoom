import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  clearClassChange,
  createEvent,
  deleteEvent,
  setClassChange,
  updateEvent,
  type ClassChangeInput,
  type EventInput,
} from '@/features/calendar/api/calendar'
import { queryKeys } from '@/lib/queryKeys'

/** Every calendar write refetches whatever ranges are cached, and the breaks. */
function useCalendarMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all(
        [queryKeys.calendar.all, queryKeys.breaks.all].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

export function useSaveEvent(classroomId: string) {
  return useCalendarMutation(({ id, input }: { id?: string; input: EventInput }) =>
    id ? updateEvent(id, input) : createEvent(classroomId, input),
  )
}

export function useDeleteEvent() {
  return useCalendarMutation(deleteEvent)
}

export function useSetClassChange(classroomId: string) {
  return useCalendarMutation(
    ({ slotId, date, change }: { slotId: string; date: string; change: ClassChangeInput }) =>
      setClassChange(classroomId, slotId, date, change),
  )
}

export function useClearClassChange() {
  return useCalendarMutation(({ slotId, date }: { slotId: string; date: string }) =>
    clearClassChange(slotId, date),
  )
}
