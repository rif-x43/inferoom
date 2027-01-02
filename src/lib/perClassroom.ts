// Choices this device keeps per classroom. Storage can fail (private mode): the choice then
// lasts for the visit only.

function readAll(key: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/** What was saved under `key` for this classroom, unchecked. */
export function readForClassroom(key: string, classroomId: string) {
  return readAll(key)[classroomId]
}

export function saveForClassroom(key: string, classroomId: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...readAll(key), [classroomId]: value }))
  } catch {
    // Kept in memory for this visit.
  }
}
