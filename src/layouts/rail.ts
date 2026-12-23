import { cn } from '@/lib/utils'

// One row shape for every sidebar control. The DOM stays the same in the rail and the
// full sidebar: the sidebar's width animates, rows fill it, and labels fade. Icons sit in
// a control-sized cell at a fixed x, so they never move, and a rail row is a circle.

export const railRow =
  'flex min-h-control w-full shrink-0 items-center overflow-hidden rounded-full text-left text-sm whitespace-nowrap transition-colors'

export const railCell = 'grid size-control shrink-0 place-items-center'

export function railLabel(rail: boolean, className?: string) {
  return cn(
    'min-w-0 flex-1 truncate pr-3 transition-opacity duration-200 ease-standard',
    rail && 'opacity-0',
    className,
  )
}
