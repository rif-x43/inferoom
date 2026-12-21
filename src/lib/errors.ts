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
