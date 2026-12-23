import type { ComponentProps, FunctionComponent } from 'react'
import IconGradient from '@/assets/brand/icon-gradient.svg?react'
import Lockup from '@/assets/brand/lockup.svg?react'
import LockupTile from '@/assets/brand/lockup-tile.svg?react'
import Mark from '@/assets/brand/mark.svg?react'
import Wordmark from '@/assets/brand/wordmark.svg?react'
import { useTheme } from '@/lib/theme'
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
  icon: IconGradient,
} satisfies Record<string, FunctionComponent<ComponentProps<'svg'>>>

export type LogoVariant = keyof typeof variants

/**
 * mark, lockup, tile and wordmark are drawn in white for dark backgrounds. There is no
 * dark-ink version yet, so on the light theme they fall back to the gradient app icon,
 * which carries its own dark tile. Placeholder until light-theme assets come from Figma.
 */
const lightFallback: Record<LogoVariant, LogoVariant> = {
  mark: 'icon',
  lockup: 'icon',
  tile: 'icon',
  wordmark: 'icon',
  icon: 'icon',
}

type LogoProps = Omit<ComponentProps<'svg'>, 'children'> & {
  variant: LogoVariant
  /** Set when a visible text label already names the app next to the logo. */
  decorative?: boolean
}

export function Logo({ variant, decorative = false, className, ...props }: LogoProps) {
  const { resolved } = useTheme()
  const Svg = variants[resolved === 'light' ? lightFallback[variant] : variant]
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
