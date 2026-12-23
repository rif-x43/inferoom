import { Pin } from 'lucide-react'
import { ListRow } from '@/components/ListRow'
import type { Announcement } from '@/features/announcements/api/announcements'
import {
  audienceLabel,
  categoryLabel,
  categoryRule,
  categoryText,
} from '@/features/announcements/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { formatPosted } from '@/lib/time'

type AnnouncementRowProps = {
  announcement: Announcement
  sections: ScheduleSection[]
  onClick: () => void
}

/** An announcement in the list: title, two lines of its text, then category, audience and author. */
export function AnnouncementRow({ announcement: a, sections, onClick }: AnnouncementRowProps) {
  const meta = [
    <span key="category" className={categoryText[a.category]}>
      {categoryLabel[a.category]}
    </span>,
    audienceLabel(a.section_id, sections),
    a.author?.full_name,
  ].filter(Boolean)

  return (
    <ListRow
      onClick={onClick}
      marker={categoryRule[a.category]}
      title={<span className="font-semibold">{a.title}</span>}
      meta={
        <>
          {a.body && <span className="line-clamp-2 block">{a.body}</span>}
          <span className="mt-1 block text-xs">
            {meta.map((part, i) => (
              <span key={i}>
                {i > 0 && ' · '}
                {part}
              </span>
            ))}
          </span>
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
