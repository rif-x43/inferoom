import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { railCell, railLabel, railRow } from '@/layouts/rail'
import { cn } from '@/lib/utils'

type NavItemProps = {
  to: string
  label: string
  icon: LucideIcon
  /** Match the path exactly (index routes). */
  end?: boolean
  /** Icon only; the label stays in the DOM (faded out) as the accessible name. */
  rail: boolean
  /** A red dot on the icon: something new is waiting there. */
  dot?: boolean
}

export function NavItem({ to, label, icon: Icon, end, rail, dot = false }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      aria-label={dot ? `${label}, new` : undefined}
      // NavLink marks the active link with aria-current="page".
      className={cn(
        railRow,
        'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
        'aria-[current=page]:bg-selected aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:[&_svg]:text-accent',
      )}
    >
      <span className={cn(railCell, 'relative')}>
        <Icon className="size-5" aria-hidden="true" />
        {dot && <NewDot className="top-2 right-2" />}
      </span>
      <span className={railLabel(rail)}>{label}</span>
    </NavLink>
  )
}

/** The unread marker, ringed in the surface colour so it reads on top of the icon. */
export function NewDot({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'absolute size-2 rounded-full bg-destructive ring-2 ring-background',
        className,
      )}
      aria-hidden="true"
    />
  )
}
