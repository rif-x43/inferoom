import { useDashboardRange } from '@/features/dashboard/hooks/useDashboardRange'
import { cardPalette } from '@/features/dashboard/cardArt'
import { CardArtwork } from '@/features/dashboard/components/CardArtwork'
import { planDashboard } from '@/features/dashboard/sections'
import type { Occurrence } from '@/features/calendar/model'
import { useSchedule } from '@/features/routine/hooks/useSchedule'
import { useZonedNow } from '@/hooks/useZonedNow'

const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * What the sidebar's glass has behind it: the class card's artwork, in the colour of the class
 * the card shows, or the brand's own indigo without one. Its own chunk, so phones skip it.
 */
export default function RailArtwork({ classroomId }: { classroomId: string | undefined }) {
  return classroomId ? <ClassArtwork classroomId={classroomId} /> : <Artwork course={null} />
}

function ClassArtwork({ classroomId }: { classroomId: string }) {
  const timeZone = useSchedule(classroomId).data?.timezone
  const now = useZonedNow(timeZone ?? deviceTimeZone)
  const range = useDashboardRange(timeZone ? classroomId : undefined, now.date)
  const { current, next, upcomingClass } = planDashboard(range.data ?? [], now)
  return <Artwork course={(current ?? next ?? upcomingClass)?.course ?? null} />
}

function Artwork({ course }: { course: Occurrence['course'] }) {
  return (
    <span className="@container absolute inset-0 block opacity-70" aria-hidden="true">
      <CardArtwork
        code={course?.code ?? ''}
        palette={cardPalette(course?.color ?? 'indigo')}
        state="on"
      />
    </span>
  )
}
