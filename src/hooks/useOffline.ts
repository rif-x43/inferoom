import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange)

/** True while the device has no connection, also when the app was opened that way. */
export function useOffline() {
  return useSyncExternalStore(subscribe, () => !onlineManager.isOnline())
}
