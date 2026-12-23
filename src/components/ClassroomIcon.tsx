import { createElement } from 'react'
import { CLASSROOM_ICONS, isClassroomIcon } from '@/components/classroomIcons'

/** One of the classroom icons by key; nothing for an unknown key. */
export function ClassroomIcon({ icon, className }: { icon: string; className?: string }) {
  if (!isClassroomIcon(icon)) return null
  return createElement(CLASSROOM_ICONS[icon], {
    className,
    strokeWidth: 2.25,
    'aria-hidden': true,
  })
}
