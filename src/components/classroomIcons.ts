/**
 * Abstract patterns a classroom can use instead of initials (drawn in ClassroomIcon). The key
 * is stored in classrooms.avatar_icon; add patterns freely, but never rename or remove a key
 * once it's in use (unknown keys fall back to initials).
 */
export const CLASSROOM_ICONS = ['arcs', 'pinwheel', 'waves', 'halftone', 'venn', 'peaks'] as const

export type ClassroomIconKey = (typeof CLASSROOM_ICONS)[number]

export function isClassroomIcon(key: string | null | undefined): key is ClassroomIconKey {
  return (CLASSROOM_ICONS as readonly (string | null | undefined)[]).includes(key)
}
