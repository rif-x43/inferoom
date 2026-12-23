// The course hues at a low chroma (--avatar-* in index.css), so initials stay AA.
const TONES = ['green', 'teal', 'cyan', 'blue', 'indigo', 'violet', 'plum', 'pink'] as const

/** The same soft tone for a user everywhere, from their id. */
export function avatarTone(userId: string) {
  let hash = 0
  for (let i = 0; i < userId.length; i++) hash = (hash * 31 + userId.charCodeAt(i)) | 0
  return TONES[Math.abs(hash) % TONES.length] ?? 'indigo'
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? '?'
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** "Inference 54A" → "I5", "Test" → "T". */
export function classroomInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return words
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}
