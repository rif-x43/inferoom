import { Columns3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { RoutineViewMode } from '@/features/routine/preferences'
import { cn } from '@/lib/utils'

/** Day or Week on one icon: the week's columns turn into a day's rows, and back. */
export function ViewSwitch({
  value,
  onChange,
}: {
  value: RoutineViewMode
  onChange: (view: RoutineViewMode) => void
}) {
  const other = value === 'week' ? 'day' : 'week'
  return (
    <Button
      variant="ghost"
      size="icon"
      className="text-muted-foreground"
      aria-label={`Show the ${other}`}
      onClick={() => {
        onChange(other)
      }}
    >
      <Columns3
        className={cn(
          'transition-transform duration-300 ease-standard',
          value === 'day' && 'rotate-90',
        )}
      />
    </Button>
  )
}
