import { useOutletContext } from 'react-router'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'

/** The classroom resolved by ClassroomLayout, for its child routes. */
export function useCurrentClassroom() {
  return useOutletContext<MyClassroom>()
}
