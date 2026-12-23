import { onlineManager } from '@tanstack/react-query'
import { WifiOff } from 'lucide-react'
import { useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange)
const isOnline = () => onlineManager.isOnline()

/** A slim notice while the device is offline: saved data shows, changes can't be sent. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, isOnline, () => true)

  return (
    <div role="status" aria-live="polite">
      {!online && (
        <p className="flex items-center justify-center gap-2 border-b bg-status-changed/10 px-4 py-2 text-center text-sm text-pretty text-status-changed-text">
          <WifiOff className="size-4 shrink-0" aria-hidden="true" />
          You’re offline. Showing what’s saved on this device; changes need a connection.
        </p>
      )}
    </div>
  )
}
