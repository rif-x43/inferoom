const NEXT_PATH_KEY = 'inferoom:next-path'

/** Same-origin relative paths only, so a crafted link can't bounce users off-site. */
export function isSafeNextPath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.startsWith('/\\') &&
    !path.startsWith('/login') &&
    !path.startsWith('/auth/')
  )
}

/** Remember where to go after sign-in. Survives the round trip to Google in the same tab. */
export function rememberNextPath(path: string) {
  if (!isSafeNextPath(path)) return
  try {
    sessionStorage.setItem(NEXT_PATH_KEY, path)
  } catch {
    // Storage can be blocked (private mode); falling back to "/" is fine.
  }
}

export function consumeNextPath(): string {
  try {
    const path = sessionStorage.getItem(NEXT_PATH_KEY)
    sessionStorage.removeItem(NEXT_PATH_KEY)
    return isSafeNextPath(path) ? path : '/'
  } catch {
    return '/'
  }
}
