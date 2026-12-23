import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type ListRowProps = {
  /** Left column, fixed width: a time, a date, an avatar. */
  leading?: ReactNode
  /** A 3 px rule before the content, coloured by course or status (a bg-* class; several stack as stripes). */
  marker?: string | string[]
  title: ReactNode
  meta?: ReactNode
  /** Right side: room, count, status word, chevron. */
  trailing?: ReactNode
  trailingMeta?: ReactNode
  /** past = faded; current = accent marker and leading text; struck = cancelled. */
  state?: 'past' | 'current' | 'struck'
  onClick?: () => void
  className?: string
}

/**
 * The one list row: hairline-separated, 56 px minimum, used for classes, agenda items,
 * members, classrooms and announcements. Wrap rows in <ul className="divide-y border-y">.
 */
export function ListRow({
  leading,
  marker,
  title,
  meta,
  trailing,
  trailingMeta,
  state,
  onClick,
  className,
}: ListRowProps) {
  const struck = state === 'struck'
  const body = (
    <>
      {leading !== undefined && (
        <span
          className={cn(
            'w-12 shrink-0 text-sm text-muted-foreground sm:w-16',
            state === 'current' && 'text-accent',
          )}
        >
          {leading}
        </span>
      )}
      <span className={cn('relative min-w-0 flex-1', marker !== undefined && 'pl-4')}>
        {marker !== undefined && (
          <span
            className={cn(
              'absolute inset-y-1 left-0 flex w-rule flex-col gap-px',
              (struck || state === 'past') && 'opacity-40',
            )}
            aria-hidden="true"
          >
            {(state === 'current' ? ['bg-accent'] : [marker].flat()).map((stripe, i) => (
              <span key={i} className={cn('flex-1 rounded-full', stripe)} />
            ))}
          </span>
        )}
        <span
          className={cn(
            'block text-base text-pretty',
            state === 'past' && 'text-muted-foreground',
            struck && 'text-muted-foreground line-through decoration-1',
          )}
        >
          {title}
        </span>
        {meta !== undefined && (
          <span className="block text-sm text-pretty text-muted-foreground">{meta}</span>
        )}
      </span>
      {(trailing !== undefined || trailingMeta !== undefined) && (
        <span className="shrink-0 text-right">
          {trailing !== undefined && (
            <span className={cn('block text-base', state === 'past' && 'text-muted-foreground')}>
              {trailing}
            </span>
          )}
          {trailingMeta !== undefined && (
            <span className="block text-sm text-muted-foreground">{trailingMeta}</span>
          )}
        </span>
      )}
    </>
  )

  const rowClass = cn('flex min-h-row w-full items-start gap-3 py-3 text-left sm:gap-4', className)

  return (
    <li>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className={cn(
            rowClass,
            '-mx-2 w-[calc(100%+1rem)] cursor-pointer rounded-md px-2 transition-colors hover:bg-hover active:bg-pressed',
          )}
        >
          {body}
        </button>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  )
}
