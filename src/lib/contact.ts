/** Short commit id of this build, or "dev". */
export const BUILD_ID = __BUILD_ID__

const NEW_ISSUE_URL = 'https://github.com/rif-x43/inferoom/issues/new'

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

/**
 * A prefilled GitHub issue. Issues are public, so the report carries only the page shape
 * (ids and invite codes removed), the build and the browser, never names or emails.
 */
export function reportProblemUrl(pathname: string, detail?: string) {
  const page = pathname.replace(UUID, ':id').replace(/^\/join\/[^/]+/, '/join/:code')
  const lines = [
    '**What happened?**',
    '',
    '',
    '**What did you expect?**',
    '',
    '',
    '---',
    `Page: ${page}`,
    `Build: ${BUILD_ID}`,
    `Browser: ${navigator.userAgent}`,
  ]
  if (detail) lines.push(`Error: ${detail.slice(0, 200)}`)
  return `${NEW_ISSUE_URL}?${new URLSearchParams({ body: lines.join('\n') }).toString()}`
}

/** Where people reach Arena Labs. Shown publicly on /privacy, /terms and /about. */
export const CONTACT_EMAIL = 'rif.x43@gmail.com'
