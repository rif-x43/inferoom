/** A lazy screen's file failed to load: usually a deploy replaced it while this tab was open. */
export function isChunkLoadError(error: unknown): error is Error {
  return (
    error instanceof TypeError &&
    // Chrome and Firefox name the module; Safari doesn't.
    /dynamically imported module|Importing a module script failed/i.test(error.message)
  )
}

const ATTEMPT_KEY = 'inferoom:chunk-recovery'

/** True once per failing file per tab session, so an automatic recovery can't loop. */
export function firstAttempt(error: Error) {
  const seen = sessionStorage.getItem(ATTEMPT_KEY)
  if (seen === error.message) return false
  sessionStorage.setItem(ATTEMPT_KEY, error.message)
  return true
}

/**
 * Gets this tab onto the newest version, then reloads. A plain reload isn't enough: the
 * service worker keeps serving the old version until the new one takes over, and a bad
 * copy of the file can sit in the caches.
 */
export async function reloadToLatest(error: Error) {
  try {
    const url = /https?:\/\/\S+?\.js/.exec(error.message)?.[0]
    if (url) {
      // Drop any cached copy of the failed file and refresh the browser's HTTP cache entry.
      await Promise.all(
        (await caches.keys()).map(async (name) => (await caches.open(name)).delete(url)),
      )
      await fetch(url, { cache: 'reload' }).catch(() => undefined)
    }
    const registration = await navigator.serviceWorker.getRegistration()
    await registration?.update()
    const waiting = registration?.waiting
    if (waiting) {
      const activated = new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          resolve()
        })
        setTimeout(resolve, 3000)
      })
      waiting.postMessage({ type: 'SKIP_WAITING' })
      await activated
    }
  } catch {
    // Recovery is best effort; the reload below still runs.
  } finally {
    window.location.reload()
  }
}
