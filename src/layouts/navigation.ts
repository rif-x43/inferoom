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
import { isAdmin } from '@/lib/roles'

export type NavTarget = {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  /** Shows a red dot while this feature has something new. */
  badge?: 'announcements'
}

/** Home: the list of my classrooms. */
export const classroomsItem: NavTarget = {
  to: '/',
  label: 'Classrooms',
  icon: LayoutGrid,
  end: true,
}

/** A classroom's tabs, in order. */
export function classroomTabs(classroom: MyClassroom): NavTarget[] {
  const base = `/c/${classroom.id}`
  return [
    { to: base, label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: `${base}/routine`, label: 'Routine', icon: Clock },
    { to: `${base}/calendar`, label: 'Calendar', icon: CalendarDays },
    {
      to: `${base}/announcements`,
      label: 'Announcements',
      icon: Megaphone,
      badge: 'announcements',
    },
    { to: `${base}/chat`, label: 'Chat', icon: MessagesSquare },
    { to: `${base}/more`, label: 'More', icon: Ellipsis },
  ]
}

/**
 * Phone bottom nav: the first five tabs. More's contents (members, info, settings, leave)
 * live in the classroom menu behind the classroom name in the top bar.
 */
export function phoneTabs(classroom: MyClassroom): NavTarget[] {
  return classroomTabs(classroom).filter((t) => t.label !== 'More')
}

/** Sidebar: every tab, plus Settings for the creator and admins. */
export function classroomItems(classroom: MyClassroom): NavTarget[] {
  return [
    ...classroomTabs(classroom),
    ...(isAdmin(classroom.role)
      ? [{ to: `/c/${classroom.id}/settings`, label: 'Settings', icon: Settings }]
      : []),
  ]
}
