import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUser } from '@/features/auth/hooks/useAuth'
import {
  createCourse,
  createSection,
  createSlot,
  deleteCourse,
  deleteSection,
  deleteSlot,
  fetchMySection,
  fetchSchedule,
  setMySection,
  updateCourse,
  updateRoutinePeriod,
  updateSection,
  updateSemester,
  updateSlot,
  type CourseInput,
  type DateRange,
  type SectionInput,
  type SlotInput,
} from '@/features/routine/api/schedule'
import { queryKeys } from '@/lib/queryKeys'

export const scheduleQuery = (classroomId: string) =>
  queryOptions({
    queryKey: queryKeys.classrooms.schedule(classroomId),
    queryFn: () => fetchSchedule(classroomId),
  })

export const mySectionQuery = (classroomId: string, userId: string) =>
  queryOptions({
    queryKey: queryKeys.classrooms.mySection(classroomId),
    queryFn: () => fetchMySection(classroomId, userId),
  })

export function useSchedule(classroomId: string) {
  return useQuery(scheduleQuery(classroomId))
}

export function useMySection(classroomId: string) {
  const user = useUser()
  return useQuery(mySectionQuery(classroomId, user.id))
}

export function useSetMySection(classroomId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sectionId: string) => setMySection(classroomId, sectionId),
    onSuccess: (_data, sectionId) => {
      queryClient.setQueryData(queryKeys.classrooms.mySection(classroomId), sectionId)
      void queryClient.invalidateQueries({ queryKey: queryKeys.classrooms.mySections() })
      // The server picks "my" classes by section. Waiting for them means the new group's
      // classes are on screen by the time it says you're in.
      return queryClient.invalidateQueries({ queryKey: queryKeys.calendar.all })
    },
  })
}

/** Every routine edit refetches the schedule and whatever calendar ranges are cached. */
function useScheduleMutation<TVariables>(
  classroomId: string,
  mutationFn: (variables: TVariables) => Promise<void>,
  alsoInvalidate: readonly (readonly string[])[] = [],
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all(
        [queryKeys.classrooms.schedule(classroomId), queryKeys.calendar.all, ...alsoInvalidate].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

export function useSaveCourse(classroomId: string) {
  return useScheduleMutation(classroomId, ({ id, input }: { id?: string; input: CourseInput }) =>
    id ? updateCourse(id, input) : createCourse(classroomId, input),
  )
}

export function useDeleteCourse(classroomId: string) {
  return useScheduleMutation(classroomId, deleteCourse)
}

export function useSaveSection(classroomId: string) {
  return useScheduleMutation(classroomId, ({ id, input }: { id?: string; input: SectionInput }) =>
    id ? updateSection(id, input) : createSection(classroomId, input),
  )
}

export function useDeleteSection(classroomId: string) {
  // Members who picked the section lose it.
  return useScheduleMutation(classroomId, deleteSection, [
    queryKeys.classrooms.mySection(classroomId),
  ])
}

export function useSaveSlot(classroomId: string) {
  return useScheduleMutation(classroomId, ({ id, input }: { id?: string; input: SlotInput }) =>
    id ? updateSlot(id, input) : createSlot(classroomId, input),
  )
}

export function useDeleteSlot(classroomId: string) {
  return useScheduleMutation(classroomId, deleteSlot)
}

export function useUpdateSemester(classroomId: string) {
  return useScheduleMutation(
    classroomId,
    ({ current, next }: { current: DateRange; next: DateRange }) =>
      updateSemester(classroomId, current, next),
  )
}

export function useUpdateRoutinePeriod(classroomId: string) {
  return useScheduleMutation(classroomId, (minutes: number) =>
    updateRoutinePeriod(classroomId, minutes),
  )
}
