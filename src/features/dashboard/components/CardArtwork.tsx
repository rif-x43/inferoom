import { useMemo, type CSSProperties } from 'react'
import Mark from '@/assets/brand/mark.svg?react'
import {
  closeUpFor,
  SHAPE,
  straightTiles,
  STRIP,
  tiltedTiles,
  type CardPalette,
  type CardState,
} from '@/features/dashboard/cardArt'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

/** Fast off the mark with a long, soft landing. */
export const MORPH = 'cubic-bezier(0.32, 0.72, 0, 1)'

const LOGO = 126
const LOGO_IN_TILE = STRIP * 0.85
/** Where the logo rests: centred on the card's right edge, which cuts it in half. */
const REST = `translate(100cqw, ${String(STRIP + 4)}px)`

/**
 * Behind the glass the artwork stops just short of the card's edges. The browser rounds the glass
 * down to whole pixels, and would otherwise leave a sliver of sharp colour beside it.
 */
const BEHIND_GLASS = `polygon(0 0, 100% 0, 100% ${String(STRIP)}px, calc(100% - 2px) ${String(STRIP)}px, calc(100% - 2px) calc(100% - 2px), 2px calc(100% - 2px), 2px ${String(STRIP)}px, 0 ${String(STRIP)}px)`

/** Pieces are placed by their centre and moved only with transform and opacity. */
const centred = (size: number): CSSProperties => ({
  width: size,
  height: size,
  left: -size / 2,
  top: -size / 2,
})

/** The logo's dot is drawn at 45 degrees; this turns it to a clock angle. */
const dotAt = (angle: number) => `rotate(${String(angle - 45)}deg)`

/**
 * The class card's artwork: one logo that moves between four states.
 * - Before class it rests half outside the card, its dot above the glass.
 * - In class it rolls onto a tile while shapes cut from its curves fan out of it.
 * - Done for today, it's back at rest and the dot has set behind the glass.
 * - On a day off it fills the card, close up.
 */
export function CardArtwork({
  code,
  palette,
  state,
}: {
  code: string
  palette: CardPalette
  state: CardState
}) {
  const tilted = useTheme().resolved === 'light'
  const { shapes, logoX, tile } = useMemo(
    () => (tilted ? tiltedTiles(code) : straightTiles(code)),
    [code, tilted],
  )
  const on = state === 'on'
  const closeUp = closeUpFor(code)

  const piece = (x: number, y: number, size: number, turn: number): CSSProperties => {
    // Nearest to the logo first, so the shapes open outwards from it.
    const delay = Math.min(140, Math.hypot(x - logoX, y - STRIP / 2) * 0.35)
    return {
      ...centred(size),
      transform: on
        ? `translate(${String(x)}px, ${String(y)}px) rotate(${String(turn)}deg) scale(1)`
        : `${REST} rotate(${String(turn + 90)}deg) scale(0.3)`,
      opacity: on ? 1 : 0,
      transition: `transform 760ms ${MORPH} ${String(delay)}ms, opacity 280ms linear ${String(on ? delay : 160)}ms`,
    }
  }
  const logoPlace: Record<CardState, string> = {
    idle: `${REST} ${dotAt(286)} scale(1)`,
    on: `translate(${String(logoX)}px, ${String(STRIP / 2)}px) ${dotAt(45)} scale(${String(LOGO_IN_TILE / LOGO)})`,
    done: `${REST} ${dotAt(237)} scale(1)`,
    free: `translate(${String(closeUp.x)}cqw, ${String(closeUp.y)}px) ${dotAt(closeUp.dot)} scale(${String(closeUp.size / LOGO)})`,
  }
  const inks = {
    '--ring-ink': on ? palette.deep : palette.mid,
    '--dot-ink': state === 'free' && tilted ? palette.deep : palette.light,
  }

  return (
    <span
      className="absolute inset-0 isolate block overflow-hidden"
      style={{ clipPath: BEHIND_GLASS }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-0 transition-opacity duration-500"
        style={{ background: palette.ground, opacity: state === 'free' ? 1 : 0 }}
      />
      {shapes.map((shape, i) => (
        <span
          key={`${String(tilted)}-${String(i)}`}
          className={cn('absolute motion-reduce:transition-none!', shape.wide && 'max-sm:hidden')}
          style={{
            ...piece(shape.x, shape.y, SHAPE, shape.turn),
            background: palette[shape.ink],
            borderRadius: shape.round ? '50%' : '100% 0 0 0',
          }}
        />
      ))}
      <span
        className="absolute motion-reduce:transition-none!"
        style={{ ...piece(logoX, STRIP / 2, tile.size, tile.turn), background: palette.mid }}
      />
      <Mark
        className="absolute motion-reduce:transition-none! [&_path]:fill-(--ring-ink) [&_path]:transition-[fill] [&_path]:duration-500 [&_path:last-child]:fill-(--dot-ink)"
        style={{
          ...inks,
          ...centred(LOGO),
          transform: logoPlace[state],
          transition: `transform 760ms ${MORPH}`,
        }}
      />
    </span>
  )
}
