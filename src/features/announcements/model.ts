import type { AnnouncementCategory } from '@/features/announcements/api/announcements'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { sectionLabel } from '@/features/routine/model'

export const categoryLabel: Record<AnnouncementCategory, string> = {
  general: 'General',
  class: 'Class',
  exam: 'Exam',
  urgent: 'Urgent',
}

/** The row's rule: urgent is red, exam the exam accent, class indigo, general quiet. */
export const categoryRule: Record<AnnouncementCategory, string> = {
  general: 'bg-border-strong',
  class: 'bg-primary',
  exam: 'bg-status-exam',
  urgent: 'bg-status-cancelled',
}

/** The category chip: a soft tint of the rule's colour. */
export const categoryChip: Record<AnnouncementCategory, string> = {
  general: 'bg-muted text-muted-foreground',
  class: 'bg-primary/15 text-accent',
  exam: 'bg-status-exam/15 text-status-exam',
  urgent: 'bg-status-cancelled/15 text-status-cancelled',
}

/** Who a post is for: "Whole class", or the section's label. */
export function audienceLabel(sectionId: string | null, sections: ScheduleSection[]) {
  if (!sectionId) return 'Whole class'
  const section = sections.find((s) => s.id === sectionId)
  return section ? `For ${sectionLabel(section)}` : 'For one section'
}
