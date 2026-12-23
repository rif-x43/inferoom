import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type SectionHeaderProps = {
  title: string
  /** Shown after the title in faint text, e.g. a count. */
  count?: number
  action?: ReactNode
  /** Heading level for the page outline; looks the same either way. */
  as?: 'h2' | 'h3'
  className?: string
}

/** Names a block of content inside a page. Small and quiet: the page title stays the only big text. */
export function SectionHeader({
  title,
  count,
  action,
  as: Heading = 'h2',
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('flex min-h-8 items-center justify-between gap-4', className)}>
      <Heading className="text-sm font-semibold">
        {title}
        {count !== undefined && <span className="ml-2 font-normal text-faint">{count}</span>}
      </Heading>
      {action}
    </div>
  )
}
