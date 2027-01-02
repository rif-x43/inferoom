import type { ReactNode } from 'react'
import {
  actualStart,
  attachExamsToClasses,
  byTime,
  isStruck,
  type Occurrence,
} from '@/features/calendar/model'
import { DashboardRow } from '@/features/dashboard/components/DashboardRow'
import { useLinger } from '@/features/routine/hooks/useMotion'
import { courseShade, toneClasses, type Tone } from '@/features/routine/model'
import { cn } from '@/lib/utils'

/**
 * One day's items as the dashboard lists them, in time order: a CT or quiz folded into the class
 * it's held in, and what's due after the classes. What's over is faded.
 */
export function DayRows({
  items: onDay,
  today,
  toneOf,
  withNotes = false,
  onOpen,
}: {
  items: Occurrence[]
  today: { date: string; minutes: number }
  /** The shown groups each item is for: one colour per group. */
  toneOf: (o: Occurrence) => Tone[]
  /** Notes and syllabuses under the names. */
  withNotes?: boolean
  /** Opens an item's details (with the CT or quiz held in it). */
  onOpen: (o: Occurrence, exam?: Occurrence) => void
}) {
  const { items, examFor } = attachExamsToClasses([...onDay].sort(byTime))
  // Rows carry their groups' colours, a stripe each, as in the routine's week.
  const marker = (o: Occurrence) => {
    const tones = toneOf(o).map((t) => toneClasses('mark', t, courseShade(o.course?.code)))
    return tones.length > 0 ? tones : undefined
  }
  return (
    <FadingRows
      rows={items.map((o) => ({
        key: o.key,
        // All-day items come first, what's due comes after the day's classes.
        at: (o.start ?? 0) + (o.kind === 'deadline' ? 24 * 60 : 0),
        node: (
          <DashboardRow
            occurrence={o}
            exam={examFor.get(o.key)}
            phase={phaseOf(o, today)}
            marker={marker(o)}
            withNote={withNotes}
            onClick={() => {
              onOpen(o, examFor.get(o.key))
            }}
          />
        ),
      }))}
    />
  )
}

/** Over, on now, or still to come. */
function phaseOf(o: Occurrence, today: { date: string; minutes: number }) {
  if (o.date !== today.date) return o.date < today.date ? 'past' : undefined
  if (o.start === null) return undefined
  const start = actualStart(o)
  const end = o.end ?? start
  if (end <= today.minutes) return 'past'
  return start <= today.minutes && !isStruck(o) ? 'now' : undefined
}

type Row = { key: string; at: number; node: ReactNode }

/** The day's rows in time order. When the filter changes, rows open up and close in place. */
function FadingRows({ rows }: { rows: Row[] }) {
  const { leaving, moved } = useLinger(rows)
  const shown = [
    ...rows.map((row) => ({ ...row, gone: false })),
    ...leaving.map((row) => ({ ...row, gone: true })),
  ].sort((a, b) => a.at - b.at)
  return shown.map(({ key, node, gone }) => (
    <div
      key={key}
      inert={gone}
      className={cn(
        'grid transition-all ease-morph',
        gone ? 'grid-rows-[0fr] opacity-0 duration-300' : 'grid-rows-[1fr] duration-500',
        moved && 'starting:grid-rows-[0fr] starting:opacity-0',
      )}
    >
      {/* Wide enough for the row's hover. */}
      <ul className="-mx-2 overflow-hidden px-2">{node}</ul>
    </div>
  ))
}
