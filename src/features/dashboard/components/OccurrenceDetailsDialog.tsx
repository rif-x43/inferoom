import { Calendar, CircleAlert, Clock, PencilLine, User, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { LinkifiedText } from '@/components/LinkifiedText'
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
  type Change,
  type Occurrence,
} from '@/features/calendar/model'
import { teacherNames } from '@/features/routine/model'
import { formatClock, formatDayLong, formatTime } from '@/lib/time'
import { cn } from '@/lib/utils'

const NOON = 12 * 60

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

/** '9:00 – 10:15 AM', '11:30 AM – 12:45 PM', '9:00 AM', or 'All day'. */
function timeOf(o: Occurrence) {
  if (o.start === null) return 'All day'
  const start = actualStart(o)
  if (o.end === null || o.end === o.start) return formatTime(start)
  const sameHalf = start < NOON === o.end < NOON
  return `${sameHalf ? formatClock(start) : formatTime(start)} – ${formatTime(o.end)}`
}

/** The room and time above are already the new ones, so these say what's different. */
function changeText(change: Change) {
  if (change.kind === 'room') return `New room, was ${change.from}`
  if (change.kind === 'late') return `${String(change.minutes)} min late`
  return changeLabel(change)
}

/**
 * What and where, the exam if there is one, when and who, then anything out of the ordinary.
 * The values speak for themselves: icons mark them, and labels are only for screen readers.
 */
function Details({ occurrence: o, exam: examInClass }: OccurrenceDetails) {
  const exam = examInClass ?? (o.kind === 'exam' ? o : undefined)
  // Classes and exams go by their course. A deadline or event has a name of its own.
  const byCourse = o.course !== null && (o.kind === 'class' || o.kind === 'exam')
  const context = byCourse || exam ? null : (o.course?.title ?? kindLabel[o.kind])

  return (
    <>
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

      {exam && (
        <div className="rounded-lg bg-status-exam/10 p-3">
          <Line
            icon={PencilLine}
            label={byCourse ? 'Exam' : undefined}
            className="font-semibold text-status-exam"
          >
            {/* Without a course, the exam's own name is already the title. */}
            {byCourse ? exam.title : 'Exam'}
          </Line>
          {exam.notes ? (
            <LinkifiedText text={exam.notes} className="mt-1 pl-6 text-sm text-pretty" />
          ) : (
            <p className="mt-1 pl-6 text-sm text-muted-foreground">No syllabus yet</p>
          )}
        </div>
      )}

      <div className="space-y-2 text-muted-foreground">
        <Line icon={Clock} className="font-semibold text-foreground">
          {timeOf(o)}
        </Line>
        <Line icon={Calendar}>{formatDayLong(o.date)}</Line>
        {o.teacher && (
          <Line icon={User} label="Teacher">
            {teacherNames(o.teacher).join(', ')}
          </Line>
        )}
      </div>

      {o.change && (
        <div>
          <Line
            icon={CircleAlert}
            className={cn('font-semibold', changeToneClass[changeTone(o.change)])}
          >
            {changeText(o.change)}
          </Line>
          {o.changeNote && (
            <p className="mt-1 pl-6 text-sm text-muted-foreground">{o.changeNote}</p>
          )}
        </div>
      )}

      {o.notes && o !== exam && <LinkifiedText text={o.notes} className="text-sm text-pretty" />}
    </>
  )
}

/** One fact with its icon; the icons share a column, and wrapped text stays clear of it. */
function Line({
  icon: Icon,
  label,
  className,
  children,
}: {
  icon: LucideIcon
  /** Says what the value is where the icon can't be seen. */
  label?: string
  className?: string
  children: ReactNode
}) {
  return (
    <p className={cn('flex gap-2 text-sm', className)}>
      <Icon className="h-5 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0">
        {label && <span className="sr-only">{label}: </span>}
        {children}
      </span>
    </p>
  )
}
