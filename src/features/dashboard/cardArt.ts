import { courseSlot, type CourseColor, type CourseSlot } from '@/features/routine/model'

/** Before class, in class, no more classes today, no classes at all today. */
export type CardState = 'idle' | 'on' | 'done' | 'free'

/** One colour family per course: lighter in light mode, darker in dark mode. */
export type CardPalette = {
  light: string
  mid: string
  deep: string
  /** The day off card's background. */
  ground: string
  /** The time bar: far enough from the other shades to read against all of them. */
  bar: string
}

/** Lightness is the same for every course; hue and how much colour it can hold differ. */
function family(hue: number, light: number[], dark: number[], bar: number): CardPalette {
  const shade = (l: number, lightChroma = 0, d: number, darkChroma = 0) =>
    `light-dark(oklch(${String(l)} ${String(lightChroma)} ${String(hue)}), oklch(${String(d)} ${String(darkChroma)} ${String(hue)}))`
  return {
    light: shade(0.94, light[0], 0.74, dark[0]),
    mid: shade(0.86, light[1], 0.57, dark[1]),
    deep: shade(0.74, light[2], 0.35, dark[2]),
    ground: shade(0.95, light[0], 0.35, dark[2]),
    bar: shade(0.52, bar, 0.87, (dark[0] ?? 0) * 0.55),
  }
}

const palettes: Record<CourseSlot, CardPalette> = {
  green: family(163, [0.05, 0.11, 0.14], [0.13, 0.115, 0.07], 0.115),
  teal: family(196, [0.045, 0.085, 0.115], [0.11, 0.095, 0.055], 0.09),
  cyan: family(225, [0.035, 0.075, 0.12], [0.115, 0.115, 0.075], 0.11),
  blue: family(253, [0.03, 0.07, 0.13], [0.12, 0.155, 0.11], 0.16),
  indigo: family(277, [0.03, 0.07, 0.125], [0.12, 0.185, 0.16], 0.2),
  violet: family(298, [0.03, 0.075, 0.145], [0.14, 0.2, 0.17], 0.22),
  plum: family(327, [0.035, 0.08, 0.16], [0.15, 0.19, 0.14], 0.2),
  pink: family(357, [0.03, 0.08, 0.16], [0.15, 0.19, 0.13], 0.2),
}

export const cardPalette = (color: CourseColor) => palettes[courseSlot[color]]

/** Repeatable random whole numbers from a course code, so a course keeps its own artwork. */
function pickerFor(code: string) {
  let h = 2166136261
  for (const ch of code) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const random = () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { random, pick: (n: number) => Math.floor(random() * n) }
}

/** Height of the open strip above the glass, in px. */
export const STRIP = 52
/** Size of a circle, or of a quarter circle, in px. */
export const SHAPE = 112
/** Shapes past this line only show on wider screens, so phones never move them. */
const PHONE = 624
const WIDEST = 1100
/** How far down the artwork runs behind the glass. */
const DEEPEST = 252

/** A circle, or a quarter circle turned to one of four corners. x and y are its centre. */
export type Shape = {
  round: boolean
  ink: 'mid' | 'deep'
  x: number
  y: number
  turn: number
  wide: boolean
}
export type Tiles = { shapes: Shape[]; logoX: number; tile: { size: number; turn: number } }

/** Dark mode: shapes touch, one rising from the glass and the next hanging from the top. */
export function straightTiles(code: string): Tiles {
  const { random, pick } = pickerFor(code)
  const shapes: Shape[] = []
  const add = (round: boolean, ink: Shape['ink'], left: number, top: number, turn: number) => {
    const wide = left >= PHONE
    shapes.push({ round, ink, x: left + SHAPE / 2, y: top + SHAPE / 2, turn, wide })
  }
  let kind = pick(4)
  let ink: Shape['ink'] = 'deep'
  let rises = pick(2) === 1
  const addToStrip = (left: number) => {
    const turn = rises ? (kind === 0 ? 0 : 90) : kind === 0 ? 270 : 180
    add(kind > 1, ink, left, rises ? 0 : STRIP - SHAPE, turn)
    kind = (kind + 1 + pick(3)) % 4
    ink = ink === 'deep' ? 'mid' : 'deep'
    rises = !rises
  }
  const tileLeft = pick(3) * SHAPE
  // Both sides start on the darker shade, so nothing merges with the logo's tile.
  for (let x = tileLeft - SHAPE; x >= 0; x -= SHAPE) addToStrip(x)
  ink = 'deep'
  for (let x = tileLeft + STRIP; x < WIDEST; x += SHAPE) addToStrip(x)
  for (const top of [96, 96 + SHAPE]) {
    for (let x = -pick(SHAPE); x < WIDEST; x += SHAPE * (1.4 + random() * 0.8)) {
      add(pick(2) === 1, pick(2) ? 'mid' : 'deep', x, top, pick(4) * 90)
    }
  }
  return { shapes, logoX: tileLeft + STRIP / 2, tile: { size: STRIP, turn: 0 } }
}

const TILT = -30

/** Light mode: one sheet of tiles turned 30 degrees around the logo, so no edge meets the glass. */
export function tiltedTiles(code: string): Tiles {
  const { pick } = pickerFor(code)
  const cos = Math.cos((TILT * Math.PI) / 180)
  const sin = Math.sin((TILT * Math.PI) / 180)
  const logoX = 44 + pick(5) * 60
  const shapes: Shape[] = []
  const fill = (from: number, to: number) => {
    for (let row = -7; row <= 11; row++) {
      for (let col = -7; col <= 11; col++) {
        if (row === 0 && col === 0) continue
        const x = logoX + SHAPE * (col * cos - row * sin)
        const y = STRIP / 2 + SHAPE * (col * sin + row * cos)
        if (x < from || x > to || y < -SHAPE - 8 || y > DEEPEST + SHAPE) continue
        // About one in five stays open.
        if (pick(5) === 0) continue
        const round = pick(3) === 0
        const ink = (row + col) % 2 ? 'deep' : 'mid'
        shapes.push({ round, ink, x, y, turn: pick(4) * 90 + TILT, wide: from > 0 })
      }
    }
  }
  fill(-SHAPE, PHONE)
  fill(PHONE + 0.001, WIDEST)
  return { shapes, logoX, tile: { size: SHAPE, turn: TILT } }
}

/** A day off looks at the logo close up. x is a share of the card's width; dot, a clock angle. */
const closeUps = [
  { size: 300, x: 29, y: 140, dot: 32 },
  { size: 257, x: 76, y: -66, dot: 214 },
  { size: 371, x: 100, y: 153, dot: 322 },
  { size: 214, x: 18, y: 4, dot: 96 },
  { size: 329, x: 46, y: -109, dot: 158 },
  { size: 271, x: 71, y: 120, dot: 306 },
] as const

export function closeUpFor(code: string) {
  return closeUps[pickerFor(code).pick(closeUps.length)] ?? closeUps[0]
}

/**
 * Where the small cards show the logo: big, turned any way, and with a stretch of its ring always
 * crossing the card, right of the middle. An exam or deadline keeps its own. x and y are its centre.
 */
export function logoHintFor(seed: string) {
  const { random } = pickerFor(seed)
  const size = 190 + random() * 130
  const ring = size * 0.4
  const angle = random() * 2 * Math.PI
  const across = 50 + random() * 38
  const down = 22 + random() * 46
  return {
    size,
    x: `calc(${String(across)}% + ${String(ring * Math.cos(angle))}px)`,
    y: down + ring * Math.sin(angle),
    turn: random() * 360,
  }
}
