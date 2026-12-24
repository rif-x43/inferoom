import type { ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  actualStart,
  changeLabel,
  changeTone,
  changeToneClass,
  type Occurrence,
} from '@/features/calendar/model'
import { teacherNames } from '@/features/routine/model'
import { formatDayLong, formatTime } from '@/lib/time'
import { cn } from '@/lib/utils'

const kindLabel: Record<Occurrence['kind'], string> = {
  class: 'Class',
  exam: 'Exam',
  deadline: 'Deadline',
  event: 'Event',
  holiday: 'Holiday',
}

export type OccurrenceDetails = {
  occurrence: Occurrence
  /** A CT or quiz held in this class period. */
  exam?: Occurrence
}

/**
 * Everything about one class, exam or deadline, without leaving the page. Read-only, with
 * room for an editor's actions in the footer.
 */
export function OccurrenceDetailsDialog({
  details,
  open,
  onOpenChange,
  actions,
}: {
  details: OccurrenceDetails | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Buttons for editors: post a change, edit the class. */
  actions?: ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {details && <Details {...details} />}
        {details && actions && <DialogFooter className="gap-2">{actions}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}

function Details({ occurrence: o, exam }: OccurrenceDetails) {
  const isClass = o.kind === 'class'
  const start = actualStart(o)
  const time =
    o.start === null
      ? 'All day'
      : o.end !== null && o.end !== o.start
        ? `${formatTime(start)} – ${formatTime(o.end)}`
        : formatTime(start)
  // A class is named after its course; an exam or deadline has its own name.
  const course = o.course && (isClass ? o.course.code : `${o.course.code} · ${o.course.title}`)
  const notes = exam?.notes ?? o.notes

  return (
    <>
      <DialogHeader>
        <p
          className={cn(
            'text-xs font-semibold',
            exam || o.kind === 'exam' ? 'text-status-exam' : 'text-accent',
          )}
        >
          {exam ? `${exam.title} in this class` : kindLabel[o.kind]}
        </p>
        <DialogTitle className="text-xl text-pretty">{o.title}</DialogTitle>
        <DialogDescription>{course ?? formatDayLong(o.date)}</DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
        <Row label="When">
          {formatDayLong(o.date)}
          <span className="block text-muted-foreground tabular-nums">{time}</span>
        </Row>
        {o.room && <Row label="Room">{o.room}</Row>}
        {o.teacher && (
          <Row label={teacherNames(o.teacher).length > 1 ? 'Teachers' : 'Teacher'}>
            {teacherNames(o.teacher).map((name) => (
              <span key={name} className="block">
                {name}
              </span>
            ))}
          </Row>
        )}
        {o.sectionName && <Row label="For">{o.sectionName}</Row>}
        {o.change && (
          <Row label="Status">
            <span className={cn('font-semibold', changeToneClass[changeTone(o.change)])}>
              {changeLabel(o.change)}
            </span>
            {o.changeNote && <span className="block text-muted-foreground">{o.changeNote}</span>}
          </Row>
        )}
      </dl>
      {(notes || !isClass || exam) && (
        <section>
          <h3 className="text-xs font-semibold text-muted-foreground">
            {isClass && !exam ? 'Notes' : 'Details'}
          </h3>
          <p
            className={cn(
              'mt-1 text-sm text-pretty whitespace-pre-line',
              !notes && 'text-muted-foreground',
            )}
          >
            {notes ?? 'Nothing added yet. Your CR can add the syllabus or topics.'}
          </p>
        </section>
      )}
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  )
}
