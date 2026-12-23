import {
  Aperture,
  Asterisk,
  Atom,
  Diamond,
  Flame,
  Hexagon,
  Infinity as InfinityIcon,
  Leaf,
  Mountain,
  Orbit,
  Shapes,
  Sigma,
  Sparkles,
  Triangle,
  Waves,
  Zap,
  type LucideIcon,
} from 'lucide-react'

/**
 * Abstract icons a classroom can use instead of initials. The key is stored in
 * classrooms.avatar_icon; add icons freely, but never rename or remove a key (unknown keys
 * fall back to initials).
 */
export const CLASSROOM_ICONS = {
  orbit: Orbit,
  atom: Atom,
  sparkles: Sparkles,
  zap: Zap,
  flame: Flame,
  leaf: Leaf,
  waves: Waves,
  mountain: Mountain,
  hexagon: Hexagon,
  triangle: Triangle,
  diamond: Diamond,
  infinity: InfinityIcon,
  sigma: Sigma,
  aperture: Aperture,
  shapes: Shapes,
  asterisk: Asterisk,
} satisfies Record<string, LucideIcon>

export type ClassroomIconKey = keyof typeof CLASSROOM_ICONS

export function isClassroomIcon(key: string | null | undefined): key is ClassroomIconKey {
  return key != null && Object.hasOwn(CLASSROOM_ICONS, key)
}
