import type { ReactNode } from 'react'
import { ListRow } from '@/components/ListRow'
import { Badge } from '@/components/ui/badge'
import {
  actualStart,
  changeLabel,
  changeTone,
  changeToneClass,
  isStruck,
  type Occurrence,
} from '@/features/calendar/model'
import { courseColorClasses } from '@/features/routine/model'
import { formatClock, formatDuration } from '@/lib/time'
import { cn } from '@/lib/utils'

type OccurrenceRowProps = {
  occurrence: Occurrence
  /** Minutes now, when the row is on today: marks the current class and fades past ones. */
  nowMinutes?: number | null
  /** Extra context before the rest of the meta line, e.g. the classroom name on Today. */
  context?: ReactNode
  /** A CT or quiz held in this class period (see attachExamsToClasses). */
  exam?: Occurrence
  /** Time, name and room only; the rest is a tap away (the dashboard's details dialog). */
  brief?: boolean
  /** With brief: keep the course code under the name (the routine's day view). */
  withCode?: boolean
  /** Who it's for, as a badge (the all-sections view); by default only exams and deadlines say. */
  sectionLabel?: string | null
  /** Overrides the course-coloured rule: one class, or a stripe per group. */
  markerClass?: string | string[]
  onClick?: () => void
}

const kindLabel: Partial<Record<Occurrence['kind'], string>> = {
  exam: 'Exam',
  event: 'Event',
  deadline: 'Due',
}

/** A class, exam or event on one day: time, course rule, title, room and what changed. */
export function OccurrenceRow({
  occurrence: o,
  nowMinutes = null,
  context,
  exam,
  brief = false,
  withCode = false,
  sectionLabel,
  markerClass,
  onClick,
}: OccurrenceRowProps) {
  const struck = isStruck(o)
  const start = actualStart(o)
  const end = o.end ?? start
  const current = !struck && nowMinutes !== null && start <= nowMinutes && nowMinutes < end
  const past = nowMinutes !== null && end <= nowMinutes

  const marker =
    markerClass ??
    (o.kind === 'exam' || o.kind === 'deadline' || exam
      ? 'bg-status-exam'
      : o.course
        ? courseColorClasses[o.course.color].rule
        : 'bg-border-strong')

  // Exams and deadlines often apply to one section or lab group: say which, up front.
  const sectionBadge =
    sectionLabel !== undefined
      ? sectionLabel
      : o.kind === 'exam' || o.kind === 'deadline'
        ? o.sectionName
        : (exam?.sectionName ?? null)

  const meta = [
    current && (
      <span key="now" className="font-semibold text-accent">
        Now · {formatDuration(end - nowMinutes)} left
      </span>
    ),
    ...(brief
      ? [withCode && o.course?.code]
      : [context, o.course?.code, !sectionBadge && o.sectionName, o.teacher]),
  ].filter(Boolean)
  const changeNote = brief ? null : o.changeNote
  const notes = brief ? null : o.notes

  const tone = o.change ? changeTone(o.change) : null

  return (
    <ListRow
      onClick={onClick}
      state={struck ? 'struck' : current ? 'current' : past ? 'past' : undefined}
      marker={marker}
      leading={
        o.start === null ? (
          <span className="text-sm">All day</span>
        ) : (
          <span className="tabular-nums">
            <span className={cn('block', !current && 'text-foreground')}>{formatClock(start)}</span>
            {/* A deadline is one moment: just its due time. */}
            {end !== start && <span className="block text-faint">{formatClock(end)}</span>}
          </span>
        )
      }
      title={
        <>
          {(exam ?? kindLabel[o.kind]) && (
            <span className="mr-2 text-sm font-semibold text-status-exam">
              {exam ? exam.title : kindLabel[o.kind]}
            </span>
          )}
          {o.title}
          {sectionBadge && (
            <Badge variant="outline" className="ml-2 align-middle tabular-nums">
              {sectionBadge}
            </Badge>
          )}
        </>
      }
      meta={
        meta.length > 0 || changeNote || notes ? (
          <>
            {meta.map((part, i) => (
              <span key={i}>
                {i > 0 && ' · '}
                {part}
              </span>
            ))}
            {changeNote && <span className="block italic">{changeNote}</span>}
            {notes && <span className="block whitespace-pre-line">{notes}</span>}
          </>
        ) : undefined
      }
      trailing={
        o.room ? (
          <span className="tabular-nums">
            {o.change?.kind === 'room' && (
              <s className="mr-2 text-faint decoration-1">{o.change.from}</s>
            )}
            {o.room}
          </span>
        ) : undefined
      }
      trailingMeta={
        o.change && tone ? (
          <span className={cn('font-semibold', changeToneClass[tone])}>
            {/* The new room is already on the line above. */}
            {o.change.kind === 'room' ? 'Room changed' : changeLabel(o.change)}
          </span>
        ) : undefined
      }
    />
  )
}
