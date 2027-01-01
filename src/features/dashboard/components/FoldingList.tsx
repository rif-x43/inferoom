import { ChevronDown } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { MORPH } from '@/features/dashboard/components/CardArtwork'
import { isListFolded, saveListFolded, type DashboardList } from '@/layouts/shellState'
import { cn } from '@/lib/utils'

type Row = { key: string; node: ReactNode }

/** Shows the first row. Opened, the others slide out downwards from under it. */
function Deck({
  rows,
  open,
  moves,
}: {
  rows: Row[]
  open: boolean
  /** False until the first tap, so nothing plays by itself when the page loads. */
  moves: boolean
}) {
  const list = useRef<HTMLDivElement>(null)
  const [heights, setHeights] = useState<number[]>([])
  const keys = rows.map((row) => row.key).join()
  useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const measure = () => {
      setHeights([...el.children].map((c) => (c as HTMLElement).offsetHeight))
    }
    measure()
    const watch = new ResizeObserver(measure)
    for (const c of el.children) watch.observe(c)
    return () => {
      watch.disconnect()
    }
  }, [keys])

  const tops: number[] = []
  let total = 0
  for (let i = 0; i < rows.length; i++) {
    tops.push(total)
    total += heights[i] ?? 0
  }
  return (
    <div
      ref={list}
      className="relative motion-reduce:transition-none!"
      style={{
        // Nothing shows above the first row, however tall the ones behind it are.
        clipPath: 'inset(-8px -16px)',
        height: open ? total : heights[0],
        transition: moves ? `height 520ms ${MORPH}` : undefined,
      }}
    >
      {rows.map((row, i) => {
        const hidden = !open && i > 0
        const delay = i === 0 ? 0 : (open ? i - 1 : rows.length - 1 - i) * 35
        // Waiting rows sit behind the first one, bottoms level.
        const top = hidden ? (heights[0] ?? 0) - (heights[i] ?? 0) : (tops[i] ?? 0)
        return (
          <div
            key={row.key}
            inert={hidden}
            className="absolute inset-x-0 top-0 motion-reduce:transition-none!"
            style={{
              transform: `translateY(${String(top)}px)`,
              zIndex: rows.length - i,
              opacity: hidden ? 0 : 1,
              transition: moves
                ? `transform 520ms ${MORPH} ${String(delay)}ms, opacity 0ms linear ${open ? '0ms' : '520ms'}`
                : undefined,
            }}
          >
            {/* The page's own colour, so a row hides the ones behind it. */}
            <ul className="bg-background">{row.node}</ul>
          </div>
        )
      })}
    </div>
  )
}

/**
 * One kind of thing on the dashboard: its name, how many, a line out to the arrow that folds it,
 * and its rows. Folded, only the first row stays, and it's still folded when you come back.
 */
export function FoldingList({
  list,
  title,
  count,
  rows,
}: {
  list: DashboardList
  title: string
  count: number
  rows: Row[]
}) {
  const [open, setOpen] = useState(() => !isListFolded(list))
  const [moves, setMoves] = useState(false)
  return (
    <section>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <h2 className="font-normal">{title}</h2>
        {count > 0 && <span className="text-faint">{count}</span>}
        <span className="mx-1 h-px flex-1 bg-border" />
        {rows.length > 1 && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${title}: ${open ? 'show only the first' : 'show all'}`}
            onClick={() => {
              setMoves(true)
              setOpen(!open)
              saveListFolded(list, open)
            }}
            className="relative cursor-pointer after:absolute after:-inset-3"
          >
            <ChevronDown
              className={cn(
                'size-4 transition-transform duration-500 motion-reduce:transition-none',
                open && 'rotate-180',
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        )}
      </div>
      <Deck open={open} moves={moves} rows={rows} />
    </section>
  )
}
