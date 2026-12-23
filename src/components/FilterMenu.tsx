import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

/** An icon that opens a pick-one menu; indigo while it filters something out. */
export function FilterMenu({
  icon,
  label,
  heading,
  active,
  value,
  onChange,
  children,
}: {
  icon: ReactNode
  /** What the button does, with the current choice: "Show: Exams". */
  label: string
  heading: string
  active: boolean
  value: string
  onChange: (value: string) => void
  /** DropdownMenuRadioItem elements, one per choice. */
  children: ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(active ? 'bg-hover text-accent' : 'text-muted-foreground')}
          aria-label={label}
        >
          {icon}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {heading}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {children}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
