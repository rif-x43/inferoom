import type { ReactElement } from 'react'
import { isClassroomIcon, type ClassroomIconKey } from '@/components/classroomIcons'

const DOTS = [6, 18, 30, 42]

// 48 × 48, drawn in currentColor (the classroom ink) at a few opacities, so every pattern
// takes the classroom's own tone and works in both themes. Bold shapes: they must still
// read at 24 px in the command palette.
const PATTERNS: Record<ClassroomIconKey, ReactElement> = {
  arcs: (
    <>
      <circle cx="0" cy="48" r="44" opacity="0.2" />
      <circle cx="0" cy="48" r="32" opacity="0.35" />
      <circle cx="0" cy="48" r="20" opacity="0.55" />
      <circle cx="0" cy="48" r="8" opacity="0.9" />
    </>
  ),
  pinwheel: (
    <>
      <path d="M0 0H24A24 24 0 0 1 0 24Z" opacity="0.85" />
      <path d="M24 24V0A24 24 0 0 1 48 24Z" opacity="0.4" />
      <path d="M48 48H24A24 24 0 0 1 48 24Z" opacity="0.85" />
      <path d="M24 24V48A24 24 0 0 1 0 24Z" opacity="0.4" />
    </>
  ),
  waves: (
    <>
      <path d="M0 16q12-8 24 0t24 0V48H0Z" opacity="0.25" />
      <path d="M0 26q12-8 24 0t24 0V48H0Z" opacity="0.45" />
      <path d="M0 36q12-8 24 0t24 0V48H0Z" opacity="0.8" />
    </>
  ),
  halftone: (
    <g opacity="0.8">
      {DOTS.flatMap((x, i) =>
        DOTS.map((y, j) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.5 + (i + j) * 0.75} />),
      )}
    </g>
  ),
  venn: (
    <>
      <circle cx="18" cy="19" r="12" opacity="0.45" />
      <circle cx="30" cy="19" r="12" opacity="0.45" />
      <circle cx="24" cy="30" r="12" opacity="0.45" />
    </>
  ),
  peaks: (
    <>
      <circle cx="12" cy="13" r="5" opacity="0.6" />
      <path d="M0 48L16 22L30 48Z" opacity="0.45" />
      <path d="M14 48L32 14L48 40V48Z" opacity="0.85" />
    </>
  ),
}

/** One of the classroom patterns by key, filling its box; nothing for an unknown key. */
export function ClassroomIcon({ icon, className }: { icon: string; className?: string }) {
  if (!isClassroomIcon(icon)) return null
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" className={className}>
      {PATTERNS[icon]}
    </svg>
  )
}
