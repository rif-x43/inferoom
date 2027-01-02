import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * The part of a popup (or a column) that scrolls when it has to. While there is more below, the
 * end fades out under an arrow that nudges downwards.
 */
export function ScrollFade({
  children,
  className,
  fadeFrom = 'from-popover',
}: {
  children: ReactNode
  className?: string
  /** The surface it sits on. */
  fadeFrom?: 'from-popover' | 'from-background'
}) {
  const end = useRef<HTMLSpanElement>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = end.current
    if (!el) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        setMore(entry ? !entry.isIntersecting : false)
      },
      { root: el.parentElement },
    )
    watch.observe(el)
    return () => {
      watch.disconnect()
    }
  }, [])

  return (
    <div className="relative flex min-h-0 flex-col">
      {/* The sides leave room for focus rings. */}
      <div className={cn('-mx-3 min-h-0 overflow-y-auto overscroll-contain px-3', className)}>
        {children}
        <span ref={end} className="block h-px" />
      </div>
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 flex h-16 items-end justify-center bg-linear-to-t to-transparent transition-opacity duration-300',
          fadeFrom,
          !more && 'opacity-0',
        )}
        aria-hidden="true"
      >
        <ChevronDown className="size-5 animate-nudge text-muted-foreground" strokeWidth={1.75} />
      </div>
    </div>
  )
}
