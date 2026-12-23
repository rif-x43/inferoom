import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { railCell, railLabel, railRow } from '@/layouts/rail'
import { RailTooltip } from '@/layouts/RailTooltip'
import { cn } from '@/lib/utils'

type NavItemProps = {
  to: string
  label: string
  icon: LucideIcon
  /** Match the path exactly (index routes). */
  end?: boolean
  /** Icon only, with the label as a tooltip. */
  rail: boolean
}

export function NavItem({ to, label, icon: Icon, end, rail }: NavItemProps) {
  return (
    <RailTooltip rail={rail} label={label}>
      <NavLink
        to={to}
        end={end}
        // A string, not NavLink's function form: the tooltip's Slot merges classNames as
        // strings. NavLink marks the active link with aria-current="page".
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
    </RailTooltip>
  )
}
