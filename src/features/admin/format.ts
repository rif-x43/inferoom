import { formatPosted } from '@/lib/time'

const whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })

export const formatCount = (n: number) => whole.format(n)

/** 'N thing' / 'N things' */
export const countOf = (n: number, singular: string, plural = `${singular}s`) =>
  `${whole.format(n)} ${n === 1 ? singular : plural}`

/** 19468 -> '19 KB', 14456499 -> '13.8 MB' (1024-based, as Supabase reports usage). */
export function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${(value >= 100 || unit < 2 ? whole : oneDecimal).format(value)} ${units[unit]}`
}

/** formatPosted, readable mid-sentence: 'made yesterday', 'active 5 min ago', 'made 12 Dec'. */
export function postedInline(iso: string) {
  const text = formatPosted(iso)
  return text === 'Just now' || text === 'Yesterday' ? text.toLowerCase() : text
}
