import {
  AlarmClock,
  Calendar,
  CircleAlert,
  Clock,
  PencilLine,
  User,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { LinkifiedText } from '@/components/LinkifiedText'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { OccurrenceHeader } from '@/features/calendar/components/OccurrenceHeader'
import {
  changeLabel,
  changeTone,
  changeToneClass,
  type Change,
  timeSpanOf,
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
  /** What's due for this class's course that day. */
  due?: Occurrence[]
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
function Details({ occurrence: o, exam: examInClass, due = [] }: OccurrenceDetails) {
  const exam = examInClass ?? (o.kind === 'exam' ? o : undefined)
  // Classes and exams go by their course. A deadline or event has a name of its own.
  const byCourse = o.course !== null && (o.kind === 'class' || o.kind === 'exam')
  const severalDays = o.endDate > o.date
  const kind = o.kind === 'holiday' && severalDays ? 'Break' : kindLabel[o.kind]
  // A label ('Extra class') says more than what kind it is.
  const context = o.label ?? (byCourse || exam ? null : (o.course?.title ?? kind))

  return (
    <>
      <OccurrenceHeader occurrence={o} context={context} byCourse={byCourse} />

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
          {timeSpanOf(o)}
        </Line>
        <Line icon={Calendar}>
          {formatDayLong(o.date)}
          {severalDays && ` – ${formatDayLong(o.endDate)}`}
        </Line>
        {o.teacher && (
          <Line icon={User} label="Teacher">
            {teacherNames(o.teacher).join(', ')}
          </Line>
        )}
      </div>

      {due.map((d) => (
        <Line key={d.key} icon={AlarmClock} label="Due" className="font-semibold text-status-exam">
          {d.title}
          {d.start !== null && `, ${formatTime(d.start)}`}
        </Line>
      ))}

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
