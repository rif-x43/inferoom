import Mark from '@/assets/brand/mark.svg?react'
import { cardPalette, logoHintFor } from '@/features/dashboard/cardArt'
import type { CourseColor } from '@/features/routine/model'

/**
 * A small card's backdrop: the logo close up, in the class card's colour, behind the class
 * card's glass. Only a hint: fainter in dark mode, where the same strength stands out more.
 */
export function LogoGlass({ seed, color }: { seed: string; color: CourseColor }) {
  const { size, x, y, turn } = logoHintFor(seed)
  return (
    <span className="absolute inset-0 block" aria-hidden="true">
      {/* Stops short of the edges, like the class card's artwork: glass is rounded down to whole
          pixels and would leave a sliver of sharp colour beside it. */}
      <span className="absolute inset-0 block" style={{ clipPath: 'inset(2px)' }}>
        <Mark
          className="absolute opacity-50 dark:opacity-16 [&_path]:fill-(--tint) [&_path]:transition-[fill] [&_path]:duration-500"
          style={{
            '--tint': cardPalette(color).mid,
            width: size,
            height: size,
            left: x,
            top: y,
            transform: `translate(-50%, -50%) rotate(${String(turn)}deg)`,
          }}
        />
      </span>
      <span className="absolute inset-0 block glass" />
    </span>
  )
}
