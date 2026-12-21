import { useEffect } from 'react'
import { toast } from 'sonner'
import { useRegisterSW } from 'virtual:pwa-register/react'

const HOUR = 60 * 60 * 1000

/**
 * Asks before swapping in a new version, so a reload never eats a half-typed form.
 * Checks for updates hourly while the app stays open (installed PWAs rarely do a full reload).
 */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      setInterval(() => void registration.update(), HOUR)
    },
  })

  useEffect(() => {
    if (!needRefresh) return
    toast('A new version of Inferoom is ready', {
      id: 'pwa-update',
      duration: Infinity,
      action: { label: 'Reload', onClick: () => void updateServiceWorker(true) },
    })
  }, [needRefresh, updateServiceWorker])

  return null
}
