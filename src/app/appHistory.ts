import {
  createPath,
  NavigationType,
  type DataRouter,
  type RouterNavigateOptions,
  type To,
} from 'react-router'

/**
 * In the installed app, Android's Back button should act like a native app's: from a
 * classroom page back to that classroom's dashboard, then to the classroom list, then
 * close. The browser would instead walk back through every screen visited. So when
 * installed, history only ever holds the path down to the current screen:
 *
 *   '/'  →  '/c/<id>'  →  '/c/<id>/<page>'
 *
 * Other screens (profile, about, …) sit one level above whatever was open, as before.
 */
const HOME = '/'
const STORE = 'inferoom:history-paths'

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
 * The path down to a screen, or null for screens outside the classroom tree:
 * '/' → ['/'], '/c/x' → ['/', '/c/x'], '/c/x/routine' → ['/', '/c/x', '/c/x/routine'].
 */
function chainOf(pathname: string): string[] | null {
  if (pathname === HOME) return [HOME]
  const match = /^\/c\/[^/]+/.exec(pathname)
  if (!match) return null
  const dashboard = match[0]
  return pathname === dashboard || pathname === `${dashboard}/`
    ? [HOME, dashboard]
    : [HOME, dashboard, pathname]
}

// The pathname at each history index, as far as this app put it there. Kept for the
// session so a reload still knows what's underneath.
let paths: string[] = loadPaths()

function loadPaths(): string[] {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(STORE) ?? '[]')
    return Array.isArray(raw) ? raw.filter((p): p is string => typeof p === 'string') : []
  } catch {
    return []
  }
}

function savePaths() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(paths))
  } catch {
    // Private mode or full storage: the mirror just lives in memory.
  }
}

/** Adds entries under the current one's position without the router noticing. */
function pushRaw(pathname: string, idx: number) {
  window.history.pushState(
    { usr: null, key: Math.random().toString(36).slice(2, 10), idx },
    '',
    pathname,
  )
  paths[idx] = pathname
}

/**
 * A launch straight onto a screen (a shared link, a notification) gets the path down to it
 * underneath, so Back walks up before closing. Call before the router is created.
 */
export function seedHistory() {
  if (!isInstalled() || window.history.length > 1) return
  const { pathname, search, hash } = window.location
  if (pathname === HOME) {
    paths = [HOME]
    savePaths()
    return
  }
  const chain = chainOf(pathname) ?? [HOME, pathname]
  window.history.replaceState({ usr: null, key: 'home', idx: 0 }, '', HOME)
  paths = [HOME]
  chain.slice(1, -1).forEach((p, n) => {
    pushRaw(p, n + 1)
  })
  const top = chain.length - 1
  window.history.pushState({ usr: null, key: 'launch', idx: top }, '', pathname + search + hash)
  paths[top] = pathname
  paths.length = top + 1
  savePaths()
}

/** Keeps the installed app's history to the path down to the current screen. */
export function keepHistoryShallow(router: DataRouter) {
  if (!isInstalled()) return
  paths[historyIndex()] = router.state.location.pathname
  savePaths()

  // A navigation that has to step back first finishes here once the step back lands.
  let pending: { to: To; opts?: RouterNavigateOptions; ancestors: string[] } | null = null

  const navigate = router.navigate.bind(router)
  router.navigate = (to: To | number | null, opts?: RouterNavigateOptions) => {
    if (typeof to === 'number') return navigate(to)
    if (to === null) return navigate(to, opts)

    const href = typeof to === 'string' ? to : createPath(to)
    const target = new URL(href, window.location.href).pathname
    const here = router.state.location.pathname
    const index = historyIndex()
    const chain = chainOf(target)

    // Outside the classroom tree: on top of the list, or in place of any other screen.
    if (!chain) return navigate(to, here === HOME ? opts : { ...opts, replace: true })

    const top = chain.length - 1
    // How much of the path down to the target is already in history.
    let matched = 0
    while (matched < top && paths[matched] === chain[matched]) matched++

    if (matched < top) {
      // A different branch (another classroom): step back to where the paths part, then
      // rebuild the rest. Without a known base, fall back to the browser's own behaviour.
      if (matched === 0) return navigate(to, opts)
      pending = { to, opts, ancestors: chain.slice(matched, top) }
      return navigate(matched - 1 - index)
    }

    if (top === index) return navigate(to, { ...opts, replace: true })
    if (top === index + 1) return navigate(to, { ...opts, replace: false })
    if (top > index) {
      // Jumping deeper (the command palette, from the list): lay the missing levels under it.
      for (let n = index + 1; n < top; n++) pushRaw(chain[n] ?? HOME, n)
      return navigate(to, { ...opts, replace: false })
    }
    // Going up: step back onto the existing entry; if that entry was a different page
    // (a filter, a search), put the requested one in its place when it lands.
    if (paths[top] !== target || href.includes('?') || href.includes('#')) {
      pending = { to, opts: { ...opts, replace: true }, ancestors: [] }
    }
    return navigate(top - index)
  }

  let seen: string | null = null
  router.subscribe((state) => {
    if (state.navigation.state !== 'idle' || seen === state.location.key) return
    seen = state.location.key
    const index = historyIndex()
    paths[index] = state.location.pathname
    // A new entry drops whatever was forward of it.
    if (state.historyAction === NavigationType.Push) paths.length = index + 1
    savePaths()

    if (pending && state.historyAction === NavigationType.Pop) {
      const { to, opts, ancestors } = pending
      pending = null
      ancestors.forEach((p, n) => {
        pushRaw(p, index + 1 + n)
      })
      void navigate(to, ancestors.length > 0 ? { ...opts, replace: false } : opts)
    }
  })
}
