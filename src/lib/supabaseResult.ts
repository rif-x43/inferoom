/**
 * RLS turns a forbidden update/delete into "0 rows affected" rather than an error.
 * Callers select the affected rows and pass them here to surface that honestly.
 */
export function expectAffected<T>(
  rows: T[] | null,
  message = "You don't have permission to do that.",
) {
  if (!rows || rows.length === 0) throw new Error(message)
  return rows
}
