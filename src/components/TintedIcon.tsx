import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

/** A CSS colour; `className` can set the variables it reads. */
export type IconTint = { color: string; className?: string }

/** An icon whose lines run through the given colours, left to right; plain without any. */
export function TintedIcon({ icon: Icon, tints }: { icon: LucideIcon; tints: IconTint[] }) {
  const id = useId()
  return (
    <Icon stroke={tints.length > 0 ? `url(#${id})` : 'currentColor'}>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="3" x2="21">
        {tints.flatMap(({ color, className }, i) =>
          [i, i + 1].map((edge) => (
            <stop
              key={`${String(i)}-${String(edge)}`}
              offset={edge / tints.length}
              className={className}
              style={{ stopColor: color }}
            />
          )),
        )}
      </linearGradient>
    </Icon>
  )
}
