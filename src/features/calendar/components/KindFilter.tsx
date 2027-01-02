import { ListFilter } from 'lucide-react'
import { TintedIcon } from '@/components/TintedIcon'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { calendarKinds, type CalendarKindFilter } from '@/features/calendar/model'
import { cn } from '@/lib/utils'

/** Each kind in the colour its dots have on the month. */
const KINDS: Record<CalendarKindFilter, { label: string; color: string }> = {
  exams: { label: 'Exams', color: 'var(--status-exam)' },
  deadlines: { label: 'Deadlines', color: 'var(--status-exam)' },
  changes: { label: 'Changes', color: 'var(--status-changed)' },
  events: { label: 'Events', color: 'var(--foreground)' },
}

/**
 * What the calendar shows: everything, or only the kinds tapped on. The icon wears their colours,
 * and turns white with all of them on.
 */
export function KindFilter({
  value,
  onChange,
}: {
  value: CalendarKindFilter[]
  onChange: (value: CalendarKindFilter[]) => void
}) {
  const colors =
    value.length === calendarKinds.length
      ? ['var(--foreground)']
      : [...new Set(value.map((k) => KINDS[k].color))]
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground data-[state=open]:bg-hover"
          aria-label={`Showing ${value.map((k) => KINDS[k].label.toLowerCase()).join(', ') || 'everything'}`}
        >
          <TintedIcon icon={ListFilter} tints={colors.map((color) => ({ color }))} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        collisionPadding={12}
        className="w-auto rounded-2xl bg-card/60 p-1 backdrop-blur-lg backdrop-saturate-150"
      >
        <div role="group" aria-label="Show only" className="flex items-center gap-1">
          {calendarKinds.map((k) => {
            const on = value.includes(k)
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  onChange(calendarKinds.filter((o) => (o === k ? !on : value.includes(o))))
                }}
                className={cn(
                  'h-8 cursor-pointer rounded-full px-3 text-xs transition-colors',
                  on
                    ? 'bg-selected font-semibold text-accent'
                    : 'text-muted-foreground hover:bg-hover hover:text-foreground',
                )}
              >
                {KINDS[k].label}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
