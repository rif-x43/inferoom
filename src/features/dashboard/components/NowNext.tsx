import { useState, type ReactNode } from 'react'
import {
  actualStart,
  changeShortLabel,
  changeTone,
  type Occurrence,
} from '@/features/calendar/model'
import { cardPalette, STRIP, type CardPalette, type CardState } from '@/features/dashboard/cardArt'
import { CardArtwork, MORPH } from '@/features/dashboard/components/CardArtwork'
import {
  daysBetween,
  formatDayShort,
  formatDuration,
  formatTime,
  WEEKDAY_LONG,
  weekdayOf,
} from '@/lib/time'
import { cn } from '@/lib/utils'

/** 'Tomorrow, 8:00 AM', 'Sunday, 8:00 AM', or 'Sun 10, 8:00 AM' from a week away. */
function dayAndTime(o: Occurrence, today: string) {
  const days = daysBetween(today, o.date)
  const day =
    days === 1 ? 'Tomorrow' : days < 7 ? WEEKDAY_LONG[weekdayOf(o.date)] : formatDayShort(o.date)
  return `${String(day)}, ${formatTime(actualStart(o))}`
}

/** A status colour pulled towards the text colour, so it reads over any artwork (4.5:1). */
const onGlass = (token: string) => `color-mix(in oklab, var(${token}) 55%, var(--foreground))`

/** Folds away smoothly when it isn't the one to read. */
function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-500',
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0',
      )}
      style={{ transitionTimingFunction: MORPH }}
      aria-hidden={!open}
    >
      <span className="block overflow-hidden">
        {/* Room for the tails of g and y, which reach below the last line. */}
        <span className="block pb-1">{children}</span>
      </span>
    </span>
  )
}

/** The line between artwork and glass: a hairline, or during class how much of it is over. */
function TimeBar({ palette, progress }: { palette: CardPalette; progress: number | null }) {
  const track = `color-mix(in srgb, ${palette.bar} 25%, transparent)`
  return (
    <span className="absolute inset-x-4 top-0 block" aria-hidden="true">
      <span
        className="absolute inset-x-0 top-0 h-px transition-opacity duration-300"
        style={{ opacity: progress === null ? 1 : 0, background: track }}
      />
      <span
        className="absolute inset-x-0 top-0 overflow-hidden transition-opacity duration-300"
        style={{ height: 3, opacity: progress === null ? 0 : 1, background: track }}
      >
        <span
          className="block h-full rounded-r-full motion-reduce:transition-none!"
          style={{
            background: palette.bar,
            transform: `translateX(${String(((progress ?? 0) - 1) * 100)}%)`,
            transition: `transform 900ms ${MORPH} ${progress === null ? '0ms' : '200ms'}`,
          }}
        />
      </span>
    </span>
  )
}

/**
 * The dashboard's class card: the class on now, else the next one today. With none left it says
 * so, and when the next one is. Tapping it opens the rest (time, teachers).
 *
 * Spacing: 8 px inside a group (code and name), 16 px between groups and around the card, as the
 * eye sees it. The classes are smaller because every line brings some space of its own.
 */
export function NowNext({
  current,
  next,
  upcoming,
  exam,
  nowMinutes,
  today,
  rest,
  onOpen,
}: {
  current: Occurrence | null
  next: Occurrence | null
  /** The first class on a later day, for when today has none left. */
  upcoming: Occurrence | undefined
  /** A CT or quiz held in the class shown. */
  exam: Occurrence | undefined
  nowMinutes: number
  today: string
  /** What to say when today has no class left, and whether it had any. */
  rest: { title: string; hadClasses: boolean }
  onOpen: (occurrence: Occurrence) => void
}) {
  const shown = current ?? next
  // The last class stays readable while it folds away.
  const [last, setLast] = useState(shown)
  if (shown && shown !== last) setLast(shown)
  const o = shown ?? upcoming
  const state: CardState = current ? 'on' : next ? 'idle' : rest.hadClasses ? 'done' : 'free'
  const palette = cardPalette(o?.course?.color ?? 'indigo')
  const start = o ? actualStart(o) : 0
  const end = o?.end ?? start
  const progress = current ? Math.min(1, (nowMinutes - start) / Math.max(1, end - start)) : null
  const late = state === 'idle' && o?.change?.kind === 'late'
  const wait = formatDuration(start - nowMinutes)
  // Late is already the status; anything else that changed gets a tag.
  const tag =
    o?.change && o.change.kind !== 'late'
      ? {
          text: o.change.kind === 'room' ? 'New room' : changeShortLabel(o.change),
          color: onGlass(
            changeTone(o.change) === 'changed' ? '--status-changed-text' : '--muted-foreground',
          ),
        }
      : null

  const content = (
    <>
      <CardArtwork code={o?.course?.code ?? o?.title ?? ''} palette={palette} state={state} />
      <span
        className="relative -mx-4 -mb-4 block px-8 pt-3 pb-6 backdrop-blur-lg backdrop-saturate-150"
        style={{ background: 'color-mix(in oklab, var(--card) 62%, transparent)' }}
      >
        <TimeBar palette={palette} progress={progress} />
        <Fold open={shown !== null}>
          <span className="flex gap-4 text-sm">
            <span>
              {current && <span className="font-semibold">Now, </span>}
              {late && (
                <span className="font-semibold" style={{ color: onGlass('--status-changed-text') }}>
                  Late,{' '}
                </span>
              )}
              {current
                ? `${formatDuration(end - nowMinutes)} left`
                : late
                  ? `in ${wait}`
                  : `In ${wait}`}
            </span>
            {(exam ?? tag) && (
              <span className="ml-auto flex gap-2 text-right font-semibold">
                {tag && <span style={{ color: tag.color }}>{tag.text}</span>}
                {exam && <span style={{ color: onGlass('--status-exam') }}>{exam.title}</span>}
              </span>
            )}
          </span>
          {(shown ?? last)?.course && (
            <span className="mt-2 block text-sm">{(shown ?? last)?.course?.code}</span>
          )}
          <span className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline-last gap-x-4">
            <span className="text-2xl leading-7 font-semibold tracking-tight text-pretty wrap-break-word">
              {(shown ?? last)?.title}
            </span>
            {o?.room && (
              <span
                className={cn(
                  'font-semibold tracking-tight whitespace-nowrap',
                  // A room number stands out; a long name like 'Auditorium' leaves the title space.
                  o.room.length > 6 ? 'text-xl leading-6' : 'text-3xl leading-4',
                )}
              >
                {o.room}
              </span>
            )}
          </span>
        </Fold>
        <Fold open={shown === null}>
          <span className="block text-2xl leading-7 font-semibold tracking-tight">
            {rest.title}
          </span>
          {upcoming && <span className="mt-1 block text-sm">{dayAndTime(upcoming, today)}</span>}
        </Fold>
      </span>
    </>
  )

  const frame =
    '@container relative block w-full overflow-hidden rounded-xl border bg-card text-left'
  return (
    <section aria-label={current ? 'Current class' : 'Next class'}>
      {o ? (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            onOpen(o)
          }}
          className={cn(frame, 'cursor-pointer transition-colors hover:border-border-strong')}
          style={{ paddingTop: STRIP }}
        >
          {content}
        </button>
      ) : (
        <div className={frame} style={{ paddingTop: STRIP }}>
          {content}
        </div>
      )}
    </section>
  )
}
