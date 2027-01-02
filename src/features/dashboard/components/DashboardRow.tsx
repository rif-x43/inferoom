import { ListRow } from '@/components/ListRow'
import {
  actualStart,
  changeShortLabel,
  changeTone,
  changeToneClass,
  isStruck,
  type Occurrence,
} from '@/features/calendar/model'
import { courseColorClasses } from '@/features/routine/model'
import { daysBetween, formatClock, formatDate, WEEKDAY_SHORT, weekdayOf } from '@/lib/time'
import { cn } from '@/lib/utils'

/** 'Today', 'Thu', or '7 Jan' from a week away. */
function dayOf(date: string, today: string) {
  const days = daysBetween(today, date)
  if (days === 0) return 'Today'
  if (days < 7) return WEEKDAY_SHORT[weekdayOf(date)]
  return formatDate(date).replace(/ \d{4}$/, '')
}

/**
 * One class, exam or deadline in the dashboard's lists and the routine's day: when, what, and where or which. The rest
 * is a tap away. In a day's list it leads with the time; with `today`, with the day.
 */
export function DashboardRow({
  occurrence: o,
  exam,
  today,
  phase,
  marker,
  withNote = false,
  onClick,
}: {
  occurrence: Occurrence
  /** A CT or quiz held in this class. */
  exam?: Occurrence
  /** Set when the rows are on different days. */
  today?: string
  /** Over (faded) or on now (its time in the accent). */
  phase?: 'past' | 'now'
  /** Instead of the course's colour: one class, or a stripe per group. */
  marker?: string | string[]
  /** Its note under the name, cut to one line: a syllabus, what to bring, why it changed. */
  withNote?: boolean
  onClick: () => void
}) {
  const start = o.start === null ? null : actualStart(o)
  const end = o.end !== null && o.end !== start ? o.end : null
  const [top, bottom] =
    today === undefined ? [start ?? 'All day', end] : [dayOf(o.date, today), start]
  const read = (value: string | number | null | undefined) =>
    typeof value === 'number' ? formatClock(value) : value

  const byCourse = o.course !== null && o.kind === 'exam'
  const trailing = byCourse ? o.title : o.kind === 'deadline' ? o.course?.code : o.room
  const note = withNote ? exam?.notes || o.changeNote || o.notes : null
  // One line: its line breaks become commas.
  const oneLine = note?.trim().replace(/[\s,]*\n[\s,]*/g, ', ')
  return (
    <ListRow
      onClick={onClick}
      state={isStruck(o) ? 'struck' : undefined}
      className={phase === 'past' ? 'opacity-55' : undefined}
      marker={marker ?? (o.course ? courseColorClasses[o.course.color].rule : 'bg-border-strong')}
      leading={
        <span className="tabular-nums">
          <span
            className={cn(
              'block',
              phase === 'now' ? 'font-semibold text-accent' : 'text-foreground',
            )}
          >
            {read(top)}
          </span>
          <span className="block text-faint">{read(bottom)}</span>
        </span>
      }
      title={byCourse ? o.course?.title : o.title}
      meta={oneLine ? <span className="block truncate">{oneLine}</span> : undefined}
      trailing={trailing ?? undefined}
      trailingMeta={
        o.change ? (
          <span className={changeToneClass[changeTone(o.change)]}>
            {o.change.kind === 'room' ? 'New room' : changeShortLabel(o.change)}
          </span>
        ) : exam ? (
          <span className="text-status-exam">{exam.title}</span>
        ) : (
          (o.label ?? undefined)
        )
      }
    />
  )
}
