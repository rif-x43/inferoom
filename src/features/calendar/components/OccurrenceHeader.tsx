import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Occurrence } from '@/features/calendar/model'
import { cn } from '@/lib/utils'

/** The top of a class's popups: course code and section, then its name and room in large. */
export function OccurrenceHeader({
  occurrence: o,
  context = null,
  byCourse = o.course !== null,
}: {
  occurrence: Occurrence
  /** What kind of thing it is, when the title doesn't say. */
  context?: string | null
  /** Goes by its course's name instead of one of its own. */
  byCourse?: boolean
}) {
  return (
    <DialogHeader className="gap-2 text-left">
      <DialogDescription className="flex flex-wrap gap-x-2 pr-8 text-xs">
        {o.course && <span className="text-foreground">{o.course.code}</span>}
        {context && <span>{context}</span>}
        {o.sectionName && <span>Section {o.sectionName}</span>}
      </DialogDescription>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline-last gap-x-4">
        <DialogTitle className="text-xl leading-6 tracking-tight text-pretty wrap-break-word">
          {byCourse ? o.course?.title : o.title}
        </DialogTitle>
        {o.room && (
          <p
            className={cn(
              'font-semibold tracking-tight whitespace-nowrap',
              o.room.length > 6 ? 'text-xl leading-6' : 'text-3xl leading-6',
            )}
          >
            <span className="sr-only">Room </span>
            {o.room}
          </p>
        )}
      </div>
    </DialogHeader>
  )
}
