import { Pin } from 'lucide-react'
import { ListRow } from '@/components/ListRow'
import type { Announcement } from '@/features/announcements/api/announcements'
import { AnnouncementChips } from '@/features/announcements/components/AnnouncementChips'
import { categoryRule } from '@/features/announcements/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { formatPosted } from '@/lib/time'

type AnnouncementRowProps = {
  announcement: Announcement
  sections: ScheduleSection[]
  onClick: () => void
}

/** An announcement in the list: title, two lines of its text, then chips for category and audience, and who posted it. */
export function AnnouncementRow({ announcement: a, sections, onClick }: AnnouncementRowProps) {
  return (
    <ListRow
      onClick={onClick}
      marker={categoryRule[a.category]}
      title={<span className="font-semibold">{a.title}</span>}
      meta={
        <>
          {a.body && <span className="mt-1 line-clamp-2 block">{a.body}</span>}
          <AnnouncementChips announcement={a} sections={sections} className="mt-3">
            {a.author && <span className="text-xs">{a.author.full_name}</span>}
          </AnnouncementChips>
        </>
      }
      trailingMeta={
        <span className="inline-flex items-center gap-1">
          {a.pinned_at && <Pin className="size-3" aria-label="Pinned" />}
          <time dateTime={a.created_at}>{formatPosted(a.created_at)}</time>
        </span>
      }
    />
  )
}
