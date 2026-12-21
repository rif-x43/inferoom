import { useEffect, useState } from 'react'
import { zonedToday } from '@/lib/time'

/** Now in a time zone, refreshed every 30 seconds and when the tab comes back. */
export function useZonedNow(timeZone: string) {
  const [now, setNow] = useState(() => zonedToday(timeZone))

  useEffect(() => {
    const tick = () => {
      setNow(zonedToday(timeZone))
    }
    const id = window.setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [timeZone])

  return now
}
