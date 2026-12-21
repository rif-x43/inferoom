import { useEffect, useState } from 'react'

/** Seconds left until `until` (epoch ms), ticking once a second. */
export function useCountdown(until: number) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (until <= Date.now()) return
    const timer = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= until) clearInterval(timer)
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [until])

  return Math.max(0, Math.ceil((until - now) / 1000))
}
