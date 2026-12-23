import { useEffect, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type PageHeaderProps = {
  title: string
  /** One line of context under the title: classroom, role and section, a date. */
  context?: ReactNode
  /** Right-aligned controls: view switch, filter, a primary action. */
  actions?: ReactNode
  className?: string
}

/** The page's only big text. Never stack a second large heading under it. */
export function PageHeader({ title, context, actions, className }: PageHeaderProps) {
  // The tab and history name the page, which also tells screen readers where they landed.
  useEffect(() => {
    document.title = `${title} · Inferoom`
    return () => {
      document.title = 'Inferoom'
    }
  }, [title])

  return (
    <header
      className={cn(
        'flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        {context && <div className="text-sm text-pretty text-muted-foreground">{context}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
