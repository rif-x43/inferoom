import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/**
 * True while the device has no connection, also when the app was opened that way: TanStack's
 * onlineManager only hears about changes, and starts out assuming there is one.
 */
export function useOffline() {
  return useSyncExternalStore(subscribe, () => !navigator.onLine)
}
