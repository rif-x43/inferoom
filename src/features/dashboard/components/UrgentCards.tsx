import { ChevronDown } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { actualStart, type Occurrence } from '@/features/calendar/model'
import { cardPalette, SHAPE, STRIP, straightTiles } from '@/features/dashboard/cardArt'
import { MORPH } from '@/features/dashboard/components/CardArtwork'
import { formatTime } from '@/lib/time'
import { cn } from '@/lib/utils'

/** Between two cards, and between the class card and these. */
const GAP = 12
/** A card's border, top and bottom or left and right. */
const BORDER = 2
const SCALE = 40 / STRIP

/** The class card's tiles, out of focus behind the whole card. */
function Glow({ o }: { o: Occurrence }) {
  const palette = cardPalette(o.course?.color ?? 'indigo')
  return (
    <span
      className="absolute -top-10 left-0 opacity-20"
      aria-hidden="true"
      style={{ filter: 'blur(14px) saturate(1.4)' }}
    >
      {straightTiles(o.course?.code ?? o.title)
        .shapes.filter((tile) => !tile.wide)
        .map((tile, i) => (
          <span
            key={i}
            className="absolute"
            style={{
              width: SHAPE * SCALE,
              height: SHAPE * SCALE,
              left: (tile.x - SHAPE / 2) * SCALE,
              top: (tile.y - SHAPE / 2) * SCALE,
              rotate: `${String(tile.turn)}deg`,
              background: palette[tile.ink],
              borderRadius: tile.round ? '50%' : '100% 0 0 0',
            }}
          />
        ))}
    </span>
  )
}

/** Keeps the number with its word: 'Problem / set 3', never a lone '3'. */
const keepNumber = (name: string) => name.replace(/ (\S{1,2})$/, '\u00a0$1')

/** 'Due 11:59 PM' is always today; an exam says which of the two days it's on. */
function whenOf(o: Occurrence, today: string) {
  const time = o.start === null ? null : formatTime(actualStart(o))
  if (o.kind === 'deadline') return time ? `Due ${time}` : 'Due today'
  const day = o.date === today ? 'Today' : 'Tomorrow'
  return time ? `${day}, ${time}` : day
}

/** How two cards share a row: by what's written on them, never narrower than their longest line. */
function shareRow(room: number, a: number, b: number): [number, number] {
  const spare = room - a - b
  let first = room / 2
  if (spare >= 0) first = a + spare / 2
  else if (a < room / 2) first = Math.max(a, room * 0.36)
  else if (b < room / 2) first = room - Math.max(b, room * 0.36)
  const width = Math.round(first)
  return [width, room - width]
}

/** What a card says while it shares the row. */
function ShortText({ o, today, more }: { o: Occurrence; today: string; more: number }) {
  return (
    <>
      <span className="block text-xs">{whenOf(o, today)}</span>
      <span className="mt-2 flex justify-between gap-2 text-xs">
        <span>{o.course?.code}</span>
        {more > 0 && <span>+{more}</span>}
      </span>
      <span className="block text-xl leading-6 font-semibold tracking-tight text-pretty wrap-break-word">
        {keepNumber(o.title)}
      </span>
    </>
  )
}

/** What it says with the full width: an exam's course too. */
function FullText({ o, today }: { o: Occurrence; today: string }) {
  const byCourse = o.course !== null && o.kind === 'exam'
  return (
    <>
      <span className="block text-xs">{whenOf(o, today)}</span>
      <span className="mt-2 block min-h-4 text-xs">{o.course?.code}</span>
      <span className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline-last gap-x-4 text-xl leading-6 font-semibold tracking-tight">
        <span className="text-pretty wrap-break-word">
          {keepNumber((byCourse ? o.course?.title : null) ?? o.title)}
        </span>
        {byCourse && <span className="max-w-40 text-right">{o.title}</span>}
      </span>
    </>
  )
}

type Sizes = { width: number; heights: Record<string, number>; widths: Record<string, number> }

/**
 * What can't wait: deadlines today and exams today or tomorrow, as small cards sharing a row under
 * the class card. Several of a kind share one card. Tapping it gives it the full width and lists
 * them; the other card moves below.
 */
export function UrgentCards({
  groups,
  today,
  onOpen,
}: {
  /** One group per kind, none of them empty. */
  groups: Occurrence[][]
  today: string
  onOpen: (occurrence: Occurrence) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [openKind, setOpenKind] = useState<string | null>(null)
  // False until the first tap, so nothing plays by itself when the page loads.
  const [moves, setMoves] = useState(false)
  const [sizes, setSizes] = useState<Sizes | null>(null)
  const keys = groups.map((items) => items.map((o) => o.key).join()).join('|')
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const parts = [...el.querySelectorAll<HTMLElement>('[data-part]')]
    const read = (size: (part: HTMLElement) => number) =>
      Object.fromEntries(parts.map((part) => [part.dataset.part ?? '', size(part)] as const))
    const measure = () => {
      setSizes({
        width: el.offsetWidth,
        heights: read((part) => part.offsetHeight),
        // Rounded up: a pixel too narrow would wrap the last word.
        widths: read((part) => Math.ceil(part.getBoundingClientRect().width)),
      })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    for (const part of parts) watch.observe(part)
    return () => {
      watch.disconnect()
    }
  }, [keys])

  const cards = groups.flatMap((items) => {
    const [first] = items
    return first ? [{ kind: first.kind, first, items }] : []
  })
  type Card = (typeof cards)[number]
  const pair = cards.length === 2
  const opened = cards.find((c) => c.kind === openKind && c.items.length > 1)
  const width = sizes?.width ?? 0
  const height = (part: string) => sizes?.heights[part] ?? 0
  const natural = (c: Card | undefined) => (sizes?.widths[`${c?.kind ?? ''}-natural`] ?? 0) + BORDER
  const shares = shareRow(width - GAP, natural(cards[0]), natural(cards[1]))

  const closedHeight = (c: Card) =>
    BORDER +
    (pair && !opened
      ? Math.max(...cards.map((x) => height(`${x.kind}-short`)))
      : height(`${c.kind}-first`))
  const openHeight = (c: Card) => BORDER + height(`${c.kind}-rows`)
  const place = (c: Card, i: number) => {
    if (opened === c) return { x: 0, y: 0, w: width, h: openHeight(c) }
    if (opened) return { x: 0, y: openHeight(opened) + GAP, w: width, h: closedHeight(c) }
    return {
      x: pair && i > 0 ? shares[0] + GAP : 0,
      y: 0,
      w: pair ? (shares[i] ?? width) : width,
      h: closedHeight(c),
    }
  }
  const total = Math.max(
    0,
    ...cards.map((c, i) => {
      const at = place(c, i)
      return at.y + at.h
    }),
  )
  const move = (...props: string[]) =>
    moves ? props.map((prop) => `${prop} 520ms ${MORPH}`).join(', ') : undefined

  return (
    <div
      ref={root}
      className="relative motion-reduce:transition-none! motion-reduce:**:transition-none!"
      style={{ height: total, transition: move('height') }}
    >
      {cards.map((c, i) => {
        const at = place(c, i)
        const open = opened === c
        const more = c.items.length - 1
        // Alone in its row, a card has space for the full text.
        const full = opened !== undefined || !pair
        const label =
          more > 0
            ? `${String(c.items.length)} ${c.kind === 'exam' ? 'exams' : 'deadlines'}`
            : [c.first.course?.code, c.first.title, whenOf(c.first, today)]
                .filter(Boolean)
                .join(', ')
        return (
          <section
            key={c.kind}
            aria-label={c.kind === 'exam' ? 'Exams' : 'Due today'}
            className="absolute top-0 left-0"
            style={{
              width: at.w,
              transform: `translate(${String(at.x)}px, ${String(at.y)}px)`,
              zIndex: open ? 1 : 0,
              transition: move('width', 'transform'),
            }}
          >
            <div
              className="relative overflow-hidden rounded-xl border bg-card transition-colors hover:border-border-strong"
              style={{ height: at.h, transition: move('height') }}
            >
              <Glow o={c.first} />
              {pair && (
                <>
                  <div
                    data-part={`${c.kind}-natural`}
                    aria-hidden="true"
                    className="invisible absolute top-0 left-0 w-max px-4 whitespace-nowrap"
                  >
                    <ShortText o={c.first} today={today} more={more} />
                  </div>
                  <div
                    data-part={`${c.kind}-short`}
                    aria-hidden="true"
                    className={cn(
                      'absolute top-0 left-0 px-4 py-3 transition-opacity duration-200',
                      full && 'opacity-0',
                    )}
                    style={{ width: (shares[i] ?? width) - BORDER }}
                  >
                    <ShortText o={c.first} today={today} more={more} />
                  </div>
                </>
              )}
              <div
                data-part={`${c.kind}-rows`}
                inert={!open}
                className={cn(
                  'absolute top-0 left-0 transition-opacity duration-300',
                  !full && 'opacity-0',
                )}
                style={{ width: width - BORDER, transitionDelay: open && pair ? '120ms' : '0ms' }}
              >
                {c.items.map((o, n) => {
                  const waiting = !open && n > 0
                  return (
                    <button
                      key={o.key}
                      type="button"
                      aria-haspopup="dialog"
                      data-part={n === 0 ? `${c.kind}-first` : undefined}
                      onClick={() => {
                        onOpen(o)
                      }}
                      className="block w-full cursor-pointer px-4 py-3 text-left"
                      style={{
                        transform: `translateY(${String(waiting ? -28 * n : 0)}px)`,
                        opacity: waiting ? 0 : 1,
                        transition: moves
                          ? `transform 520ms ${MORPH} ${String(open ? n * 45 : 0)}ms, opacity 260ms linear ${String(open ? 80 + n * 45 : 0)}ms`
                          : undefined,
                      }}
                    >
                      <FullText o={o} today={today} />
                    </button>
                  )
                })}
              </div>
              {more > 0 && (
                <span
                  className={cn(
                    'absolute top-9 right-4 grid text-xs transition-opacity duration-200',
                    !full && 'opacity-0',
                  )}
                  aria-hidden="true"
                >
                  <span
                    className={cn(
                      'col-start-1 row-start-1 text-right transition-opacity duration-200',
                      open && 'opacity-0',
                    )}
                  >
                    +{more}
                  </span>
                  <ChevronDown
                    className={cn(
                      'col-start-1 row-start-1 size-4 justify-self-end transition-[opacity,rotate] duration-300',
                      open ? 'rotate-180' : 'opacity-0',
                    )}
                    strokeWidth={1.75}
                  />
                </span>
              )}
              {/* The whole card while closed; opened, only the arrow, so the rows can be tapped. */}
              <button
                type="button"
                aria-expanded={more > 0 ? open : undefined}
                aria-haspopup={more > 0 ? undefined : 'dialog'}
                aria-label={open ? `Close ${label}` : label}
                onClick={() => {
                  if (more === 0) {
                    onOpen(c.first)
                    return
                  }
                  setMoves(true)
                  setOpenKind(open ? null : c.kind)
                }}
                className={cn(
                  'absolute cursor-pointer rounded-xl',
                  open ? 'top-5 right-0 size-12' : 'inset-0',
                )}
              />
            </div>
          </section>
        )
      })}
    </div>
  )
}
