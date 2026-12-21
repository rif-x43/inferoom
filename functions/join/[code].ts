/**
 * Cloudflare Pages Function for /join/:code.
 *
 * Link previews (WhatsApp, Messenger) don't run JavaScript, so this injects the
 * classroom name and member count into the built index.html's meta tags. The SPA
 * still boots normally from the same HTML. Any failure serves the default tags.
 */

interface Env {
  // Same public values the build uses. The anon key is public by design.
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_ANON_KEY?: string
}

type Preview = { name: string; memberCount: number }

// Mirrors public.normalize_invite_code() and the code check constraint.
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/
const LOOKUP_TIMEOUT_MS = 1500
const CACHE_SECONDS = 300

export const onRequestGet: PagesFunction<Env, 'code'> = async (context) => {
  const { request, env, params } = context
  const page = await env.ASSETS.fetch(new URL('/', request.url))
  if (!page.ok || !page.headers.get('content-type')?.includes('text/html')) return page

  const raw = typeof params.code === 'string' ? params.code : ''
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!CODE_PATTERN.test(code)) return page

  const preview = await lookupPreview(code, request.url, env, context.waitUntil.bind(context))
  return preview ? withPreviewTags(page, preview, request.url) : page
}

async function lookupPreview(
  code: string,
  requestUrl: string,
  env: Env,
  waitUntil: (promise: Promise<unknown>) => void,
): Promise<Preview | null> {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = env
  if (!url || !key) return null

  // Edge cache per data centre. Found and not-found results are both cached briefly;
  // errors and timeouts are not, so the next crawler retries.
  const cache = caches.default
  const cacheKey = new Request(new URL(`/__join-preview/${code}`, requestUrl))
  const cached = await cache.match(cacheKey)
  if (cached) return parsePreview(await cached.json())

  let preview: Preview | null
  try {
    const response = await fetch(`${url}/rest/v1/rpc/preview_invite`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: code }),
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    })
    if (!response.ok) return null
    preview = parsePreview(await response.json())
  } catch {
    return null
  }

  waitUntil(
    cache.put(
      cacheKey,
      new Response(JSON.stringify(preview ? [toRow(preview)] : []), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
        },
      }),
    ),
  )
  return preview
}

function toRow(preview: Preview) {
  return { name: preview.name, member_count: preview.memberCount }
}

/** preview_invite returns `[{ name, member_count }]` or `[]`. Anything else counts as no preview. */
function parsePreview(body: unknown): Preview | null {
  if (!Array.isArray(body)) return null
  const row: unknown = body[0]
  if (typeof row !== 'object' || row === null) return null
  if (!('name' in row) || !('member_count' in row)) return null
  const { name, member_count: memberCount } = row
  if (typeof name !== 'string' || !name.trim() || typeof memberCount !== 'number') return null
  return { name: name.trim().slice(0, 80), memberCount }
}

function withPreviewTags(page: Response, { name, memberCount }: Preview, url: string) {
  const members = `${memberCount} ${memberCount === 1 ? 'member' : 'members'}`
  const title = `Join ${name} on Inferoom`
  const description = `${members} · Routine, exams, announcements and chat for your class.`

  const setContent = (value: string) => ({
    element(element: Element) {
      element.setAttribute('content', value)
    },
  })

  // HTMLRewriter escapes attribute values and text content, so names can't inject markup.
  const html = new HTMLRewriter()
    .on('title', {
      element(element) {
        element.setInnerContent(title)
      },
    })
    .on('meta[name="description"]', setContent(description))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[property="og:url"]', setContent(url))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))
    .transform(page)

  const response = new Response(html.body, html)
  // The HTML differs per code and must not outlive a revoked invite in shared caches.
  response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
  return response
}
