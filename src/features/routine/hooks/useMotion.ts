import { useEffect, useState } from 'react'

/** Which way a date (or view) just moved: 1 later, -1 earlier, 0 on the first look. */
export function useTurn(date: string) {
  const [turn, setTurn] = useState<{ date: string; by: -1 | 0 | 1 }>({ date, by: 0 })
  if (turn.date !== date) setTurn({ date, by: date > turn.date ? 1 : -1 })
  return turn.by
}

/** How long something that left stays to fade out. */
const LINGER = 320

/**
 * Keeps items that just left for a moment, so they can fade instead of vanishing. `moved` is
 * false until the first change, so nothing plays by itself when the page opens.
 */
export function useLinger<T extends { key: string }>(items: readonly T[]) {
  const keys = items.map((i) => i.key).join()
  const [seen, setSeen] = useState({ keys, items, leaving: [] as T[], moved: false })
  if (seen.keys !== keys) {
    const here = new Set(items.map((i) => i.key))
    const leaving = [...seen.items, ...seen.leaving].filter((i) => !here.has(i.key))
    setSeen({ keys, items, leaving, moved: true })
  }
  const { leaving, moved } = seen
  useEffect(() => {
    if (leaving.length === 0) return
    const timer = setTimeout(() => {
      setSeen((now) => ({ ...now, leaving: [] }))
    }, LINGER)
    return () => {
      clearTimeout(timer)
    }
  }, [leaving])
  return { leaving, moved }
}
