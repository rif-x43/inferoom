// Checks the colour tokens in src/styles/index.css, in both themes:
//   1. AA contrast (4.5:1) for every text token on every surface it can sit on
//   2. 3:1 for course markers and the focus ring against the page and cards
//   3. AA for avatar initials on every avatar tone, and classroom initials on every tile
//   4. status colours stay apart from each other and from every course hue,
//      in normal vision and simulated protanopia and deuteranopia
// Usage: node scripts/check-colors.mjs [--write]   (--write updates docs/design.md)
// Exits 1 if any check fails.
import { readFileSync, writeFileSync } from 'node:fs'
import { format, resolveConfig } from 'prettier'

const CSS = process.env.COLOR_CSS ?? 'src/styles/index.css'
const DOC = 'docs/design.md'
const css = readFileSync(CSS, 'utf8').replace(/\r\n/g, '\n')

// ---------- read the custom properties per theme ----------

function blocks(selector) {
  const out = {}
  const re = new RegExp(
    `(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`,
    'g',
  )
  for (const m of css.matchAll(re)) {
    for (const d of m[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[d[1]] = d[2].trim()
  }
  return out
}
const shared = blocks(':root,\n.dark')
const light = { ...blocks(':root'), ...shared }
const dark = { ...light, ...blocks('.dark'), ...shared }
const THEMES = { light, dark }

function expand(vars, value, depth = 0) {
  if (depth > 20) throw new Error(`var() loop in ${value}`)
  const next = value.replace(/var\((--[\w-]+)\)/g, (_, name) => {
    if (!(name in vars)) throw new Error(`Unknown token ${name}`)
    return vars[name]
  })
  return next === value ? value : expand(vars, next, depth + 1)
}

// ---------- colour maths ----------

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}
function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363288628 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
const srgbToOklab = (rgb) => linearToOklab(rgb.map(toLinear))
const oklabToSrgb = (lab) => oklabToLinear(lab).map(toGamma)

function splitArgs(s) {
  const out = []
  let depth = 0
  let cur = ''
  for (const ch of s) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      out.push(cur.trim())
      cur = ''
    } else cur += ch
  }
  out.push(cur.trim())
  return out
}

/** Returns { rgb: [r,g,b] gamma sRGB 0-1, a: alpha, inGamut }. */
function parse(value) {
  const v = value.trim()
  if (v === 'transparent') return { rgb: [0, 0, 0], a: 0, inGamut: true }
  let m = v.match(/^#([0-9a-f]{6})$/i)
  if (m) {
    const n = parseInt(m[1], 16)
    return { rgb: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255], a: 1, inGamut: true }
  }
  m = v.match(/^oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/)
  if (m) {
    const [L, C, H] = [+m[1], +m[2], (+m[3] * Math.PI) / 180]
    const raw = oklabToSrgb([L, C * Math.cos(H), C * Math.sin(H)])
    const inGamut = raw.every((c) => c >= -0.001 && c <= 1.001)
    return { rgb: raw.map((c) => Math.min(1, Math.max(0, c))), a: m[4] ? +m[4] : 1, inGamut }
  }
  m = v.match(/^color-mix\(in oklab,\s*(.*)\)$/)
  if (m) {
    const [first, second] = splitArgs(m[1])
    const pm = first.match(/^(.*)\s+([\d.]+)%$/)
    if (!pm) throw new Error(`Unsupported color-mix: ${v}`)
    const p = +pm[2] / 100
    const A = parse(pm[1])
    const B = parse(second)
    if (B.a === 0) return { ...A, a: A.a * p }
    const la = srgbToOklab(A.rgb)
    const lb = srgbToOklab(B.rgb)
    return {
      rgb: oklabToSrgb(la.map((x, i) => x * p + lb[i] * (1 - p))),
      a: 1,
      inGamut: A.inGamut && B.inGamut,
    }
  }
  throw new Error(`Unsupported colour: ${v}`)
}

/** Browsers composite in gamma sRGB. */
const over = (top, bottom) => ({
  rgb: top.rgb.map((c, i) => c * top.a + bottom.rgb[i] * (1 - top.a)),
  a: 1,
  inGamut: top.inGamut && bottom.inGamut,
})

const luminance = (rgb) => {
  const [r, g, b] = rgb.map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a.rgb), luminance(b.rgb)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const hex = (c) =>
  '#' +
  c.rgb
    .map((x) =>
      Math.round(x * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

// Machado, Oliveira and Fernandes (2009), severity 1.0, applied in linear sRGB.
const CVD = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
}
function simulate(rgb, type) {
  if (type === 'normal') return rgb
  const lin = rgb.map(toLinear)
  return CVD[type].map((row) =>
    toGamma(
      Math.min(
        1,
        Math.max(
          0,
          row.reduce((sum, k, i) => sum + k * lin[i], 0),
        ),
      ),
    ),
  )
}
const deltaE = (a, b, type) => {
  const p = srgbToOklab(simulate(a.rgb, type))
  const q = srgbToOklab(simulate(b.rgb, type))
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

// ---------- checks ----------

const TEXT = [
  'foreground',
  'muted-foreground',
  'faint',
  'accent',
  'destructive',
  'status-changed-text',
]
const BASES = ['background', 'card', 'popover']
const LAYERS = ['muted', 'hover', 'selected', 'tint-today', 'tint-holiday']
const PAIRS = [
  ['primary-foreground', 'primary'],
  ['primary-foreground', 'primary-hover'],
  ['accent-foreground', 'accent'],
  ['destructive-foreground', 'destructive'],
]
const COURSES = Object.keys(shared)
  .filter((k) => k.startsWith('--course-') && !k.endsWith('-fill') && /oklch/.test(shared[k]))
  .map((k) => k.slice(9))
const AVATARS = COURSES.map((c) => `avatar-${c}`)
const CLASSROOMS = COURSES.map((c) => `classroom-${c}`)
const STATUS = ['status-cancelled', 'status-changed', 'status-exam']

const AA = 4.5
const NON_TEXT = 3
// Smallest OKLab distance we accept between a status colour and anything else.
// 0.02 is about one just-noticeable step; markers are small, so ask for several.
const MIN_STATUS_DE = 0.08

const failures = []
const report = []
const fmt = (n) => n.toFixed(2)

for (const [theme, vars] of Object.entries(THEMES)) {
  const color = (name) => parse(expand(vars, `var(--${name})`))
  const solid = (name, base) => over(color(name), color(base))

  // Every surface a text can sit on: the three bases, and each layer composited on each base.
  const surfaces = []
  for (const base of BASES) {
    surfaces.push([base, color(base)])
    for (const layer of LAYERS) surfaces.push([`${layer} on ${base}`, solid(layer, base)])
  }

  const rows = []
  for (const text of TEXT) {
    let worst = { ratio: Infinity, on: '' }
    for (const [on, surface] of surfaces) {
      const ratio = contrast(color(text), surface)
      if (ratio < worst.ratio) worst = { ratio, on }
    }
    const ok = worst.ratio >= AA
    if (!ok) failures.push(`${theme}: ${text} is ${fmt(worst.ratio)}:1 on ${worst.on}`)
    rows.push(`| ${text} | ${fmt(worst.ratio)} | ${worst.on} | ${ok ? 'pass' : 'FAIL'} |`)
  }
  for (const [text, bg] of PAIRS) {
    const ratio = contrast(color(text), color(bg))
    const ok = ratio >= AA
    if (!ok) failures.push(`${theme}: ${text} on ${bg} is ${fmt(ratio)}:1`)
    rows.push(`| ${text} | ${fmt(ratio)} | ${bg} | ${ok ? 'pass' : 'FAIL'} |`)
  }

  const markerRows = []
  for (const name of [...COURSES.map((c) => `course-${c}`), 'ring']) {
    const c = color(name)
    if (!c.inGamut) failures.push(`${theme}: ${name} is outside sRGB`)
    const worst = Math.min(...['background', 'card'].map((b) => contrast(c, color(b))))
    const ok = worst >= NON_TEXT
    if (!ok) failures.push(`${theme}: ${name} is ${fmt(worst)}:1 against the page`)
    markerRows.push(`| ${name} | ${hex(c)} | ${fmt(worst)} | ${ok ? 'pass' : 'FAIL'} |`)
  }

  let avatarWorst = Infinity
  for (const name of AVATARS) {
    const ratio = contrast(color('foreground'), color(name))
    avatarWorst = Math.min(avatarWorst, ratio)
    if (ratio < AA) failures.push(`${theme}: initials on ${name} are ${fmt(ratio)}:1`)
  }
  // Routine tones (.tone-* in index.css): every group hue and each course shade. Bright fills under dark text, past tints under tinted text, markers 3:1.
  let fillWorst = Infinity
  const num = (name) => Number(expand(vars, `var(--${name})`))
  const groups = Object.keys(shared).filter((k) => /^--group-\d+-h$/.test(k))
  for (const g of groups) {
    const h = num(g.slice(2))
    const markC = num('course-c') * 1.1
    const mark = parse(`oklch(${num('course-l')} ${markC} ${h})`)
    if (!mark.inGamut) failures.push(`${theme}: ${g} marker is outside sRGB`)
    const markRatio = Math.min(...['background', 'card'].map((x) => contrast(mark, color(x))))
    if (markRatio < NON_TEXT)
      failures.push(`${theme}: ${g} marker is ${fmt(markRatio)}:1 against the page`)
    for (let shade = 0; shade < 4; shade++) {
      const live = parse(
        `oklch(${num('live-l') - shade * num('live-l-step')} ${num('live-c') + shade * num('live-c-step')} ${h})`,
      )
      const past = parse(
        `oklch(${num('past-l') - shade * num('past-l-step')} ${num('past-c')} ${h})`,
      )
      const ink = parse(`oklch(${num('past-ink-l')} ${num('past-ink-c')} ${h})`)
      for (const [what, bg, fg] of [
        ['live', live, color('on-fill')],
        ['past', past, ink],
      ]) {
        if (!bg.inGamut || !fg.inGamut)
          failures.push(`${theme}: ${g} ${what} shade ${shade} is outside sRGB`)
        const ratio = contrast(fg, bg)
        fillWorst = Math.min(fillWorst, ratio)
        if (ratio < AA)
          failures.push(`${theme}: text on ${g} ${what} shade ${shade} is ${fmt(ratio)}:1`)
      }
    }
  }
  let classroomWorst = Infinity
  for (const name of CLASSROOMS) {
    const c = color(name)
    if (!c.inGamut) failures.push(`${theme}: ${name} is outside sRGB`)
    const ratio = contrast(color('classroom-ink'), c)
    classroomWorst = Math.min(classroomWorst, ratio)
    if (ratio < AA) failures.push(`${theme}: initials on ${name} are ${fmt(ratio)}:1`)
  }

  // Markers sit on the page, so compare them as painted there.
  const painted = (name) => over(color(name), color('background'))
  const visionRows = []
  for (const type of ['normal', 'protanopia', 'deuteranopia']) {
    let statusMin = { d: Infinity, pair: '' }
    for (const s of STATUS) {
      for (const other of [...STATUS, ...COURSES.map((c) => `course-${c}`)]) {
        if (other === s || (STATUS.includes(other) && STATUS.indexOf(other) < STATUS.indexOf(s)))
          continue
        const d = deltaE(painted(s), painted(other), type)
        if (d < statusMin.d) statusMin = { d, pair: `${s} / ${other}` }
      }
    }
    let courseMin = { d: Infinity, pair: '' }
    for (let i = 0; i < COURSES.length; i++) {
      for (let j = i + 1; j < COURSES.length; j++) {
        const d = deltaE(painted(`course-${COURSES[i]}`), painted(`course-${COURSES[j]}`), type)
        if (d < courseMin.d) courseMin = { d, pair: `${COURSES[i]} / ${COURSES[j]}` }
      }
    }
    const ok = statusMin.d >= MIN_STATUS_DE
    if (!ok)
      failures.push(`${theme} ${type}: ${statusMin.pair} only ${statusMin.d.toFixed(3)} apart`)
    visionRows.push(
      `| ${type} | ${statusMin.d.toFixed(3)} (${statusMin.pair}) | ${courseMin.d.toFixed(3)} (${courseMin.pair}) | ${ok ? 'pass' : 'FAIL'} |`,
    )
  }

  report.push(
    `### ${theme[0].toUpperCase() + theme.slice(1)}`,
    '',
    `Page background ${hex(color('background'))}. Text, worst case over every surface and state layer:`,
    '',
    '| Text | Worst ratio | On | AA |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    `Markers against the page and cards (needs 3:1). Avatar initials: worst ${fmt(avatarWorst)}:1. Classroom initials: worst ${fmt(classroomWorst)}:1. Routine tones: worst ${fmt(fillWorst)}:1.`,
    '',
    '| Marker | Colour | Worst ratio | 3:1 |',
    '| --- | --- | --- | --- |',
    ...markerRows,
    '',
    `Colour distance (OKLab ΔE). Status colours must stay ${MIN_STATUS_DE} apart from each other and from every course. Course-to-course is reported only: courses are always named by their code too.`,
    '',
    '| Vision | Closest status pair | Closest course pair | Status check |',
    '| --- | --- | --- | --- |',
    ...visionRows,
    '',
  )
}

const output = [
  `Generated by \`npm run check:colors\`. ${failures.length === 0 ? 'All checks pass.' : `${failures.length} failing.`}`,
  '',
  ...report,
].join('\n')

if (process.argv.includes('--write')) {
  const doc = readFileSync(DOC, 'utf8')
  const start = '<!-- colour-check:start -->'
  const end = '<!-- colour-check:end -->'
  const a = doc.indexOf(start)
  const b = doc.indexOf(end)
  if (a < 0 || b < 0) throw new Error(`${DOC} needs ${start} and ${end} markers`)
  const next = `${doc.slice(0, a + start.length)}\n\n${output}\n${doc.slice(b)}`
  const options = (await resolveConfig(DOC)) ?? {}
  writeFileSync(DOC, await format(next, { ...options, filepath: DOC }))
}

console.log(output)
if (failures.length > 0) {
  console.error(`\n${failures.join('\n')}`)
  process.exit(1)
}
