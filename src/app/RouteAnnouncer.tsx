import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/** How long a page may take to show its heading (it can wait on data). */
const WAIT_MS = 5000
const POLL_MS = 100

/**
 * After a client-side navigation, moves focus to the new page's heading and announces its
 * title, so keyboard and screen reader users land at the top of the page and hear where
 * they are. Query and hash changes aren't navigations; the first load keeps the browser's
 * own focus.
 */
export function RouteAnnouncer() {
  const { pathname } = useLocation()
  const region = useRef<HTMLDivElement>(null)
  const handled = useRef<string | null>(null)

  useEffect(() => {
    // The first path is the initial load. StrictMode's second run sees the same path.
    if (handled.current === null || handled.current === pathname) {
      handled.current = pathname
      return
    }
    handled.current = pathname
    // Cleared first so a title that matches the last one is still read out.
    if (region.current) region.current.textContent = ''

    const focusedBefore = document.activeElement
    const started = performance.now()
    let timer = 0

    const settle = () => {
      const heading = document.querySelector<HTMLElement>('h1')
      if (!heading && performance.now() - started < WAIT_MS) {
        timer = window.setTimeout(settle, POLL_MS)
        return
      }
      const target = heading ?? document.getElementById('main')
      // Someone who already moved on (typed in a field, opened a menu) keeps their place.
      const untouched =
        document.activeElement === focusedBefore || document.activeElement === document.body
      if (target && untouched) {
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1
        target.focus({ preventScroll: true })
      }
      if (region.current) region.current.textContent = document.title
    }
    // Pages set document.title in an effect; this runs after them.
    timer = window.setTimeout(settle, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [pathname])

  return (
    <div ref={region} role="status" aria-live="polite" aria-atomic="true" className="sr-only" />
  )
}
