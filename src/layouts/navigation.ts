import {
  CalendarDays,
  Clock,
  Ellipsis,
  House,
  Megaphone,
  MessagesSquare,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'

export type NavTarget = { to: string; label: string; icon: LucideIcon; end?: boolean }

export const homeItem: NavTarget = { to: '/', label: 'Today', icon: House, end: true }

/** The classroom pages, in sidebar order. */
export function classroomItems(classroom: MyClassroom): NavTarget[] {
  const base = `/c/${classroom.id}`
  return [
    { to: base, label: 'Calendar', icon: CalendarDays, end: true },
    { to: `${base}/routine`, label: 'Routine', icon: Clock },
    { to: `${base}/announcements`, label: 'Notices', icon: Megaphone },
    { to: `${base}/chat`, label: 'Chat', icon: MessagesSquare },
    { to: `${base}/more`, label: 'More', icon: Ellipsis },
    ...(classroom.role === 'admin'
      ? [{ to: `${base}/settings`, label: 'Settings', icon: Settings }]
      : []),
  ]
}

/** Phone bottom nav: five thumb-sized tabs. Chat and settings live under More. */
export function bottomItems(classroom: MyClassroom): NavTarget[] {
  const base = `/c/${classroom.id}`
  return [
    { ...homeItem, label: 'Home' },
    { to: `${base}/routine`, label: 'Routine', icon: Clock },
    { to: base, label: 'Calendar', icon: CalendarDays, end: true },
    { to: `${base}/announcements`, label: 'Notices', icon: Megaphone },
    { to: `${base}/more`, label: 'More', icon: Ellipsis },
  ]
}
