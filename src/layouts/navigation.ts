import {
  CalendarDays,
  Clock,
  Ellipsis,
  LayoutDashboard,
  LayoutGrid,
  Megaphone,
  MessagesSquare,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'

export type NavTarget = {
  to: string
  label: string
  /** For the phone bottom nav, where six tabs share 360 px. */
  shortLabel?: string
  icon: LucideIcon
  end?: boolean
}

/** Home: the list of my classrooms. */
export const classroomsItem: NavTarget = {
  to: '/',
  label: 'Classrooms',
  icon: LayoutGrid,
  end: true,
}

/** A classroom's tabs, in order. The phone bottom nav shows the same set. */
export function classroomTabs(classroom: MyClassroom): NavTarget[] {
  const base = `/c/${classroom.id}`
  return [
    { to: base, label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
    { to: `${base}/routine`, label: 'Routine', icon: Clock },
    { to: `${base}/calendar`, label: 'Calendar', icon: CalendarDays },
    { to: `${base}/announcements`, label: 'Notices', icon: Megaphone },
    { to: `${base}/chat`, label: 'Chat', icon: MessagesSquare },
    { to: `${base}/more`, label: 'More', icon: Ellipsis },
  ]
}

/** Sidebar: the tabs, plus Settings for admins (on phones it sits under More). */
export function classroomItems(classroom: MyClassroom): NavTarget[] {
  return [
    ...classroomTabs(classroom),
    ...(classroom.role === 'admin'
      ? [{ to: `/c/${classroom.id}/settings`, label: 'Settings', icon: Settings }]
      : []),
  ]
}
