import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// The named spacing tokens from index.css (`h-control`, `px-page`, `min-h-row`…). Without
// them tailwind-merge can't tell `h-control` and `h-12` conflict, and both survive.
const twMerge = extendTailwindMerge({
  extend: { theme: { spacing: ['section', 'row', 'rule', 'dot', 'page', 'control'] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
