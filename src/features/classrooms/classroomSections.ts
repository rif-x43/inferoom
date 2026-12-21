import {
  CalendarDays,
  Clock,
  Ellipsis,
  Megaphone,
  MessagesSquare,
  type LucideIcon,
} from 'lucide-react'

export type ClassroomSection = {
  /** Relative to /c/:classroomId. */
  path: string
  label: string
  /** Fits the phone bottom nav. */
  shortLabel: string
  icon: LucideIcon
}

export const classroomSections: ClassroomSection[] = [
  { path: '', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { path: 'routine', label: 'Routine', shortLabel: 'Routine', icon: Clock },
  { path: 'announcements', label: 'Announcements', shortLabel: 'Notices', icon: Megaphone },
  { path: 'chat', label: 'Chat', shortLabel: 'Chat', icon: MessagesSquare },
  { path: 'more', label: 'More', shortLabel: 'More', icon: Ellipsis },
]

export function sectionHref(classroomId: string, path: string) {
  return path ? `/c/${classroomId}/${path}` : `/c/${classroomId}`
}
