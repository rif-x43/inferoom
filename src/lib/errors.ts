/** A readable message from Supabase/PostgREST/Auth errors or anything thrown. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return "You're offline. Check your connection and try again."
  }
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { message } = error
    if (typeof message === 'string' && message) return message
  }
  return fallback
}

/**
 * errorMessage, but with screen-specific text for Postgres constraint errors, keyed by
 * SQLSTATE: 23505 unique, 23503 still referenced / unknown reference, 23514 check.
 * Messages raised by our own functions (P0001) are already written for people.
 */
export function dbErrorMessage(error: unknown, messages: Record<string, string | undefined>) {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error
    const message = typeof code === 'string' ? messages[code] : undefined
    if (message) return message
  }
  return errorMessage(error)
}
