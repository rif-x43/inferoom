import { useState, type ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * The label as a tooltip, only while the sidebar is a rail. Always rendered, so toggling
 * the sidebar keeps the same DOM and its transitions run.
 */
export function RailTooltip({
  rail,
  label,
  children,
}: {
  rail: boolean
  label: ReactNode
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Tooltip open={rail && open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}
