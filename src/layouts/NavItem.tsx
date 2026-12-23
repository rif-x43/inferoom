import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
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
  const link = (
    <NavLink
      to={to}
      end={end}
      aria-label={rail ? label : undefined}
      className={({ isActive }) =>
        cn(
          'flex min-h-control items-center gap-3 rounded-full text-sm whitespace-nowrap transition-colors',
          rail ? 'w-control justify-center' : 'px-3',
          isActive
            ? 'bg-selected font-semibold text-foreground [&>svg]:text-accent'
            : 'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
        )
      }
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      {!rail && <span className="truncate">{label}</span>}
    </NavLink>
  )
  if (!rail) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}
