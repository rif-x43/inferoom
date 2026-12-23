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
}

export function NavItem({ to, label, icon: Icon, end, rail }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      // NavLink marks the active link with aria-current="page".
      className={cn(
        railRow,
        'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
        'aria-[current=page]:bg-selected aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:[&_svg]:text-accent',
      )}
    >
      <span className={railCell}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className={railLabel(rail)}>{label}</span>
    </NavLink>
  )
}
