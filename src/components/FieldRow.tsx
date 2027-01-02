import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { SelectContent } from '@/components/ui/select'
import { cn } from '@/lib/utils'

/** Turns a select's trigger into plain text with its arrow, for use in a FieldRow. It fills the row. */
export const bareSelect =
  'w-auto max-w-full flex-1 justify-start gap-1 rounded-md border-0 bg-transparent px-0 py-0 hover:bg-transparent'

/**
 * Turns a text input into plain text on a line, for use in a FieldRow. In these popups an arrow
 * means choose and a line means type.
 */
export const bareInput =
  'typing-line h-control w-full min-w-0 outline-none placeholder:text-faint focus-visible:outline-none'

/** A row's choices: they open over the empty right side, so the row and its neighbours stay readable. */
export function RowSelectContent({ children }: { children: ReactNode }) {
  return (
    <SelectContent
      position="popper"
      align="end"
      // Level with the row instead of under it.
      sideOffset={-40}
      className="max-w-64 *:data-radix-select-viewport:min-w-0"
    >
      {children}
    </SelectContent>
  )
}

/** One fact you can change: its icon, then the value itself. The details popup, but editable. */
export function FieldRow({
  icon: Icon,
  className,
  children,
}: {
  icon: LucideIcon
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex min-h-control items-center gap-3 text-sm', className)}>
      <Icon
        className="size-4 shrink-0 text-muted-foreground"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">{children}</div>
    </div>
  )
}
