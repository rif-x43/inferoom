import { cn } from '@/lib/utils'

type SegmentedControlProps<T extends string> = {
  label: string
  options: readonly { value: T; label: string; disabled?: boolean }[]
  value: T
  onChange: (value: T) => void
  size?: 'default' | 'sm'
  className?: string
}

/** Switches between views of the same data: Day / Week, filter chips, theme. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'default',
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 rounded-full border p-1',
        size === 'default' ? 'h-control' : 'h-8',
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={o.disabled}
            onClick={() => {
              onChange(o.value)
            }}
            className={cn(
              'cursor-pointer rounded-full px-3 text-sm transition-colors disabled:cursor-default disabled:opacity-50',
              active
                ? 'bg-selected font-semibold text-foreground'
                : 'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
