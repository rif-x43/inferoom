// What the routine remembers on this device. Storage can fail (private mode): the choice then
// lasts for the visit only.

import { readForClassroom, saveForClassroom } from '@/lib/perClassroom'

export type RoutineViewMode = 'day' | 'week'

const VIEW_KEY = 'inferoom:routine-view'
const SECTIONS_KEY = 'inferoom:routine-sections'

export const isRoutineView = (v: string | null): v is RoutineViewMode => v === 'day' || v === 'week'

/** The view last picked, in any classroom; null before the first pick. */
export function savedRoutineView() {
  try {
    const v = localStorage.getItem(VIEW_KEY)
    return isRoutineView(v) ? v : null
  } catch {
    return null
  }
}

export function saveRoutineView(view: RoutineViewMode) {
  try {
    localStorage.setItem(VIEW_KEY, view)
  } catch {
    // Kept in the address for this visit.
  }
}

/** Groups picked in a classroom, and the group they were picked from. */
type SavedSections = { mine: string | null; picked: string[] }

/** The groups last picked in this classroom; null once the member has moved to another group. */
export function savedSections(classroomId: string, mine: string | null) {
  const saved = readForClassroom(SECTIONS_KEY, classroomId) as SavedSections | undefined
  return saved?.mine === mine && Array.isArray(saved.picked) ? saved.picked : null
}

export function saveSections(classroomId: string, mine: string | null, picked: string[]) {
  saveForClassroom(SECTIONS_KEY, classroomId, { mine, picked } satisfies SavedSections)
}
