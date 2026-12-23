import type { ComponentProps, FunctionComponent } from 'react'
import IconGradient from '@/assets/brand/icon-gradient.svg?react'
import LockupDark from '@/assets/brand/lockup-dark.svg?react'
import Lockup from '@/assets/brand/lockup.svg?react'
import LockupTile from '@/assets/brand/lockup-tile.svg?react'
import MarkDark from '@/assets/brand/mark-dark.svg?react'
import Mark from '@/assets/brand/mark.svg?react'
import WordmarkDark from '@/assets/brand/wordmark-dark.svg?react'
import Wordmark from '@/assets/brand/wordmark.svg?react'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

/**
 * Final brand assets from Figma. Never redraw, recolour or retype them:
 * size them with a height class (e.g. `h-8`) and let the viewBox keep the ratio.
 */
type Svg = FunctionComponent<ComponentProps<'svg'>>

/** White ink, for the dark theme. */
const onDark = {
  mark: Mark,
  lockup: Lockup,
  tile: LockupTile,
  wordmark: Wordmark,
  icon: IconGradient,
} satisfies Record<string, Svg>

export type LogoVariant = keyof typeof onDark

/**
 * Dark ink (#111111, same geometry, the orbit dot keeps its colour), for the light theme.
 * There's no dark-ink tile lockup, so `tile` falls back to the gradient app icon, which
 * carries its own dark tile.
 */
const onLight: Record<LogoVariant, Svg> = {
  mark: MarkDark,
  lockup: LockupDark,
  tile: IconGradient,
  wordmark: WordmarkDark,
  icon: IconGradient,
}

type LogoProps = Omit<ComponentProps<'svg'>, 'children'> & {
  variant: LogoVariant
  /** Set when a visible text label already names the app next to the logo. */
  decorative?: boolean
}

export function Logo({ variant, decorative = false, className, ...props }: LogoProps) {
  const { resolved } = useTheme()
  const Svg = (resolved === 'light' ? onLight : onDark)[variant]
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
