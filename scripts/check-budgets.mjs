// Performance budgets for the built app, in gzipped kB (what a phone downloads).
//   initial: everything dist/index.html loads before the first screen (entry script,
//            modulepreloads, CSS). This is the number that matters on mobile data.
//   entry:   the app's own entry chunk
//   css:     all CSS
//   lazy:    any other chunk (route screens, dialogs, the command palette)
// The 3D hero on the landing and login pages, when it lands, gets its own budget of
// 150 kB (CLAUDE.md) under `named`.
// Usage: node scripts/check-budgets.mjs   (after `vite build`). Exits 1 if over budget.
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET = { initial: 260, entry: 45, css: 20, lazy: 25 }
/** Chunk name prefix → its own budget, for chunks that are big on purpose. */
const named = {}

const DIST = 'dist'
const kb = (bytes) => bytes / 1024
const gz = (file) => kb(gzipSync(readFileSync(`${DIST}/${file}`)).length)

const html = readFileSync(`${DIST}/index.html`, 'utf8')
const initialFiles = new Set(
  [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]),
)
const entry = /<script[^>]+src="\/(assets\/[^"]+\.js)"/.exec(html)?.[1]
if (!entry) {
  console.error('check-budgets: no entry script in dist/index.html. Run `vite build` first.')
  process.exit(1)
}

const assets = readdirSync(`${DIST}/assets`)
  .filter((f) => /\.(js|css)$/.test(f))
  .map((f) => ({ file: `assets/${f}`, size: gz(`assets/${f}`) }))

const rows = []
const check = (label, size, limit) => {
  rows.push({ label, size, limit, over: size > limit })
}

check(
  'initial load',
  assets.filter((a) => initialFiles.has(a.file)).reduce((s, a) => s + a.size, 0),
  BUDGET.initial,
)
check('entry chunk', assets.find((a) => a.file === entry)?.size ?? 0, BUDGET.entry)
check(
  'css',
  assets.filter((a) => a.file.endsWith('.css')).reduce((s, a) => s + a.size, 0),
  BUDGET.css,
)

for (const a of assets) {
  if (initialFiles.has(a.file) || a.file.endsWith('.css')) continue
  const name = a.file.slice('assets/'.length).replace(/-[\w-]{8}\.js$/, '')
  const limit =
    Object.entries(named).find(([prefix]) => name.startsWith(prefix))?.[1] ?? BUDGET.lazy
  if (a.size > limit * 0.8) check(`lazy ${name}`, a.size, limit)
}
const largestLazy = assets
  .filter((a) => !initialFiles.has(a.file) && a.file.endsWith('.js'))
  .sort((a, b) => b.size - a.size)[0]

console.log('Budgets (gzip kB)')
for (const r of rows) {
  const mark = r.over ? 'OVER' : 'ok  '
  console.log(
    `  ${mark} ${r.label.padEnd(28)} ${r.size.toFixed(1).padStart(6)} / ${String(r.limit).padStart(3)}`,
  )
}
if (largestLazy) {
  console.log(`  largest lazy chunk: ${largestLazy.file} ${largestLazy.size.toFixed(1)} kB`)
}

const over = rows.filter((r) => r.over)
if (over.length > 0) {
  console.error(
    `\n${String(over.length)} budget(s) exceeded. Lazy-load it, trim it, or raise the budget on purpose.`,
  )
  process.exit(1)
}
