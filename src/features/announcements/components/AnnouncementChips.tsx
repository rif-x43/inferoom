import { Pin } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Announcement } from '@/features/announcements/api/announcements'
import { audienceLabel, categoryChip, categoryLabel } from '@/features/announcements/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { cn } from '@/lib/utils'

const chip = 'inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs leading-none'

/** Category, audience and, if asked, pinned, as a row of small chips. */
export function AnnouncementChips({
  announcement: a,
  sections,
  showPinned = false,
  className,
  children,
}: {
  announcement: Announcement
  sections: ScheduleSection[]
  showPinned?: boolean
  className?: string
  /** Comes last on the row, such as who posted it. */
  children?: ReactNode
}) {
  return (
    <span className={cn('flex flex-wrap items-center gap-2', className)}>
      <span className={cn(chip, 'font-semibold', categoryChip[a.category])}>
        {categoryLabel[a.category]}
      </span>
      <span className={cn(chip, 'border text-muted-foreground')}>
        {audienceLabel(a.section_id, sections)}
      </span>
      {showPinned && a.pinned_at && (
        <span className={cn(chip, 'border text-muted-foreground')}>
          <Pin className="size-3" aria-hidden="true" />
          Pinned
        </span>
      )}
      {children}
    </span>
  )
}
