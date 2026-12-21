import type { ComponentProps, FunctionComponent } from 'react'
import Lockup from '@/assets/brand/lockup.svg?react'
import LockupTile from '@/assets/brand/lockup-tile.svg?react'
import Mark from '@/assets/brand/mark.svg?react'
import Wordmark from '@/assets/brand/wordmark.svg?react'
import { cn } from '@/lib/utils'

/**
 * Final brand assets from Figma. Never redraw, recolour or retype them:
 * size them with a height class (e.g. `h-8`) and let the viewBox keep the ratio.
 */
const variants = {
  mark: Mark,
  lockup: Lockup,
  tile: LockupTile,
  wordmark: Wordmark,
} satisfies Record<string, FunctionComponent<ComponentProps<'svg'>>>

export type LogoVariant = keyof typeof variants

type LogoProps = Omit<ComponentProps<'svg'>, 'children'> & {
  variant: LogoVariant
  /** Set when a visible text label already names the app next to the logo. */
  decorative?: boolean
}

export function Logo({ variant, decorative = false, className, ...props }: LogoProps) {
  const Svg = variants[variant]
  return (
    <Svg
      {...props}
      className={cn('block w-auto shrink-0', className)}
      {...(decorative
        ? { 'aria-hidden': true, focusable: false }
        : { role: 'img', 'aria-label': 'Inferoom' })}
    />
  )
}
