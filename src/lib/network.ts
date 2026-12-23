const FETCH_FAILED = /failed to fetch|networkerror|load failed|network request failed|fetch failed/i

/**
 * True when a request never got an answer (offline, DNS, dropped connection), as opposed to
 * an answer we didn't like. supabase-js reports these as fetch's TypeError, an Auth or
 * Functions "fetch" error, or a PostgREST error whose message is the fetch failure and
 * whose code is "". Other TypeErrors are bugs, and retrying a bug only repeats it.
 */
export function isNetworkError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  if (
    'name' in error &&
    (error.name === 'AuthRetryableFetchError' || error.name === 'FunctionsFetchError')
  ) {
    return true
  }
  return 'message' in error && typeof error.message === 'string' && FETCH_FAILED.test(error.message)
}
