/** Short commit id of this build, or "dev". */
export const BUILD_ID = __BUILD_ID__

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

/**
 * A prefilled email to Arena Labs. It carries only the page shape (ids and invite codes
 * removed, so a forwarded report can't open anyone's classroom), the build and the browser.
 */
export function reportProblemUrl(pathname: string, detail?: string) {
  const page = pathname.replace(UUID, ':id').replace(/^\/join\/[^/]+/, '/join/:code')
  const lines = [
    'What happened?',
    '',
    '',
    'What did you expect?',
    '',
    '',
    '---',
    `Page: ${page}`,
    `Build: ${BUILD_ID}`,
    `Browser: ${navigator.userAgent}`,
  ]
  if (detail) lines.push(`Error: ${detail.slice(0, 200)}`)
  // Not URLSearchParams: mail apps show its "+" for a space literally. CRLF per RFC 6068.
  const subject = encodeURIComponent(`Inferoom problem on ${page}`)
  const body = encodeURIComponent(lines.join('\r\n'))
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
}

/** Where people reach Arena Labs. Shown publicly on /privacy, /terms and /about. */
export const CONTACT_EMAIL = 'rif.x43@gmail.com'
