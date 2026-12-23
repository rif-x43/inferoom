import type { DataRouter, RouterNavigateOptions, To } from 'react-router'

/**
 * In the installed app, Android's Back button should act like a native app's: back to the
 * classroom list, then close. The browser would instead walk back through every screen
 * visited. So when installed, history holds at most two entries: the list ('/') and the
 * screen on top of it.
 */
const HOME = '/'

function isInstalled() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS home-screen apps.
    ('standalone' in navigator && navigator.standalone === true)
  )
}

/** The history index React Router keeps in each entry's state. */
function historyIndex() {
  const state: unknown = window.history.state
  return state !== null &&
    typeof state === 'object' &&
    'idx' in state &&
    typeof state.idx === 'number'
    ? state.idx
    : 0
}

/**
 * A launch straight onto a screen (a shared link, a notification) gets the list underneath,
 * so Back lands there before closing. Call before the router is created.
 */
export function seedHistory() {
  if (!isInstalled() || window.history.length > 1 || window.location.pathname === HOME) return
  const here = window.location.pathname + window.location.search + window.location.hash
  window.history.replaceState({ usr: null, key: 'home', idx: 0 }, '', HOME)
  window.history.pushState({ usr: null, key: 'launch', idx: 1 }, '', here)
}

/** Keeps the installed app's history at the list plus one screen. */
export function keepHistoryShallow(router: DataRouter) {
  if (!isInstalled()) return

  // From the list, a screen goes on top; from any other screen, it takes that screen's place.
  const navigate = router.navigate.bind(router)
  router.navigate = (to: To | number | null, opts?: RouterNavigateOptions) => {
    if (typeof to === 'number') return navigate(to)
    const fromHome = router.state.location.pathname === HOME
    return navigate(to, fromHome ? opts : { ...opts, replace: true })
  }

  // Arriving at the list from a screen leaves it on top of the list's own entry: step back
  // onto that one, so the next Back closes the app.
  let handled: string | null = null
  router.subscribe((state) => {
    if (state.location.pathname !== HOME || state.navigation.state !== 'idle') return
    if (handled === state.location.key) return
    handled = state.location.key
    const index = historyIndex()
    if (index > 0) window.history.go(-index)
  })
}
