// Dev-only: a sample week to judge course markers and status labels together.
import { cn } from '@/lib/utils'
import { COURSE, RULE, type Slot } from './samples'

type Status = 'cancelled' | 'changed' | 'exam'
type Block = {
  slot: Slot
  start: number
  end: number
  label?: string
  status?: Status
  /** Parallel classes (labs for two groups) share the row: lane index and lane count. */
  lane?: [number, number]
}
type Day = {
  label: string
  blocks: Block[]
  today?: boolean
  holiday?: string
  due?: string
}

const t = (h: number, m = 0) => h * 60 + m
const AXIS_START = t(8)
const AXIS_END = t(15, 20)
const span = (minutes: number) => `${String((minutes / (AXIS_END - AXIS_START)) * 100)}%`
const pct = (min: number) => span(min - AXIS_START)

const WEEK: Day[] = [
  {
    label: 'Sun 20',
    blocks: [
      { slot: 'green', start: t(8), end: t(8, 50), label: '7A01' },
      { slot: 'cyan', start: t(8, 50), end: t(9, 40), label: '7A01' },
      { slot: 'indigo', start: t(9, 40), end: t(10, 30), label: '7A02' },
      { slot: 'teal', start: t(11), end: t(13, 30), label: 'Lab 1' },
    ],
  },
  {
    label: 'Mon 21',
    blocks: [
      { slot: 'violet', start: t(8), end: t(8, 50), label: '7A01' },
      { slot: 'plum', start: t(8, 50), end: t(9, 40), label: '+15 min', status: 'changed' },
      { slot: 'pink', start: t(9, 40), end: t(10, 30), label: '7A01' },
      { slot: 'blue', start: t(11), end: t(13, 30), label: 'Lab 3' },
    ],
  },
  {
    label: 'Tue 22',
    blocks: [
      { slot: 'cyan', start: t(8), end: t(8, 50), label: 'CT2', status: 'exam' },
      { slot: 'green', start: t(8, 50), end: t(9, 40), label: '7A01' },
      {
        slot: 'violet',
        start: t(9, 40),
        end: t(10, 30),
        label: 'Cancelled',
        status: 'cancelled',
      },
      { slot: 'teal', start: t(11), end: t(13, 30), label: 'A1 · Lab 1', lane: [0, 2] },
      { slot: 'blue', start: t(11), end: t(13, 30), label: 'A2 · Lab 3', lane: [1, 2] },
    ],
  },
  {
    label: 'Wed 23',
    today: true,
    due: 'Due · Assignment 3',
    blocks: [
      { slot: 'indigo', start: t(8), end: t(8, 50), label: '7A02' },
      { slot: 'plum', start: t(8, 50), end: t(9, 40), label: 'Room 7B04', status: 'changed' },
      { slot: 'green', start: t(9, 40), end: t(10, 30), label: '7A01' },
      { slot: 'pink', start: t(11), end: t(11, 50), label: 'Moved', status: 'changed' },
      { slot: 'cyan', start: t(14, 30), end: t(15, 20), label: '7A01' },
    ],
  },
  { label: 'Thu 24', holiday: 'Holiday · Winter break', blocks: [] },
]

const HOURS = [
  [t(8), '8 AM'],
  [t(9), '9'],
  [t(10), '10'],
  [t(11), '11'],
  [t(12), '12 PM'],
  [t(13), '1'],
  [t(14), '2'],
  [t(15), '3'],
] as const

const LABEL_CLASS: Record<Status, string> = {
  cancelled: 'text-status-cancelled',
  changed: 'text-status-changed-text',
  exam: 'text-status-exam font-semibold',
}

function summary(day: Day) {
  const all = day.blocks.filter((b) => b.status !== 'cancelled')
  if (all.length === 0) return ''
  const fmt = (m: number) =>
    `${String(((Math.floor(m / 60) + 11) % 12) + 1)}:${String(m % 60).padStart(2, '0')}`
  return `${String(all.length)} classes · ${fmt(Math.min(...all.map((b) => b.start)))}–${fmt(Math.max(...all.map((b) => b.end)))}`
}

const NOW = t(10, 12)

export function WeekStrip() {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[44rem]">
        <div className="relative ml-16 h-6 text-xs text-faint">
          {HOURS.map(([min, label]) => (
            <span key={min} className="absolute -translate-x-1/2" style={{ left: pct(min) }}>
              {label}
            </span>
          ))}
        </div>
        <ul className="divide-y border-y">
          {WEEK.map((day) => (
            <li
              key={day.label}
              className={cn(
                'flex h-row items-stretch',
                day.today && 'bg-tint-today',
                day.holiday && 'bg-tint-holiday',
              )}
            >
              <span
                className={cn(
                  'flex w-16 shrink-0 items-center text-sm',
                  day.today ? 'font-semibold text-accent' : 'text-muted-foreground',
                )}
              >
                {day.label}
              </span>
              <div className="relative flex-1">
                {day.holiday && (
                  <span className="absolute inset-y-0 left-2 flex items-center text-sm text-muted-foreground">
                    {day.holiday}
                  </span>
                )}
                {day.blocks.map((b) => {
                  const [lane, lanes] = b.lane ?? [0, 1]
                  return (
                    <div
                      key={`${b.slot}-${String(b.start)}`}
                      className="absolute px-px py-1"
                      style={{
                        left: pct(b.start),
                        width: span(b.end - b.start),
                        top: `${String((lane / lanes) * 100)}%`,
                        height: `${String(100 / lanes)}%`,
                      }}
                    >
                      <div className="relative flex h-full min-w-0 flex-col justify-center overflow-hidden rounded-md border bg-card pr-1 pl-3 text-xs">
                        <span
                          className={cn(
                            'absolute inset-y-1 left-1 w-rule rounded-full',
                            RULE[b.slot],
                            b.status === 'cancelled' && 'opacity-40',
                          )}
                        />
                        <span
                          className={cn(
                            'font-semibold whitespace-nowrap',
                            b.status === 'cancelled' && 'text-muted-foreground line-through',
                          )}
                        >
                          {COURSE[b.slot]}
                          {lanes > 1 && (
                            <span className="ml-1 font-normal text-muted-foreground">
                              {b.label}
                            </span>
                          )}
                        </span>
                        {lanes === 1 && b.label && (
                          <span
                            className={cn(
                              'whitespace-nowrap',
                              b.status ? LABEL_CLASS[b.status] : 'text-muted-foreground',
                            )}
                          >
                            {b.label}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
                {day.today && (
                  <div
                    className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-accent"
                    style={{ left: pct(NOW) }}
                  >
                    <span className="absolute -top-px left-1 rounded-sm bg-accent px-1 text-xs text-accent-foreground">
                      10:12
                    </span>
                  </div>
                )}
              </div>
              <span className="flex w-36 shrink-0 flex-col items-end justify-center pl-2 text-right text-xs text-faint">
                <span>{summary(day)}</span>
                {day.due && <span className="font-semibold text-foreground">{day.due}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
