import { useSyncExternalStore } from 'react'

// The inline script in index.html applies the saved theme before first paint, using the
// same storage key and colours. Keep the two in sync.

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'inferoom:theme'
const THEME_COLOR: Record<ResolvedTheme, string> = { dark: '#07071A', light: '#F7F7FA' }
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

const isPreference = (value: string | null): value is ThemePreference =>
  value === 'system' || value === 'light' || value === 'dark'

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isPreference(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

function resolve(preference: ThemePreference): ResolvedTheme {
  if (preference !== 'system') return preference
  return darkQuery().matches ? 'dark' : 'light'
}

function apply(theme: ResolvedTheme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

let preference = readPreference()
const listeners = new Set<() => void>()
const notify = () => {
  for (const l of listeners) l()
}

export function setThemePreference(next: ThemePreference) {
  preference = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Private mode: the choice lasts for this visit.
  }
  apply(resolve(next))
  notify()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Follow the OS while on "system", and other tabs when they change the setting.
  const onSystem = () => {
    if (preference === 'system') {
      apply(resolve('system'))
      notify()
    }
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    preference = readPreference()
    apply(resolve(preference))
    notify()
  }
  const query = darkQuery()
  query.addEventListener('change', onSystem)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    query.removeEventListener('change', onSystem)
    window.removeEventListener('storage', onStorage)
  }
}

const snapshot = () => `${preference}:${resolve(preference)}`

/** The saved preference and the theme actually showing. */
export function useTheme() {
  const value = useSyncExternalStore(subscribe, snapshot)
  const [pref = 'system', resolved = 'dark'] = value.split(':')
  return {
    preference: isPreference(pref) ? pref : 'system',
    resolved: resolved === 'light' ? 'light' : 'dark',
    setPreference: setThemePreference,
  } as const
}
