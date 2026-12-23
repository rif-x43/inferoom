import { ListFilter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { leafSections } from '@/features/routine/model'
import { cn } from '@/lib/utils'

type SectionFilterMenuProps = {
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
  /** Ticked sections or lab groups. Whole-batch classes always show. */
  picked: readonly string[]
  /** What the menu starts on: the member's own group, else everything. */
  initial: readonly string[]
  onChange: (picked: string[]) => void
}

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

/**
 * Whose classes to show: All, then one tick per lab group (or section without groups).
 * Ticks combine. The icon turns indigo while it shows something other than the start.
 */
export function SectionFilterMenu({
  sections,
  mySection,
  picked,
  initial,
  onChange,
}: SectionFilterMenuProps) {
  const choices = leafSections(sections)
  const allIds = choices.map((s) => s.id)
  const all = allIds.every((id) => picked.includes(id))
  const names = choices.filter((s) => picked.includes(s.id)).map((s) => s.name)
  const summary = all ? 'all sections' : names.length > 0 ? names.join(', ') : 'whole batch only'
  // Keeps the menu open so several boxes can be ticked in a row.
  const keepOpen = (event: Event) => {
    event.preventDefault()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            sameSet(picked, initial) ? 'text-muted-foreground' : 'bg-hover text-accent',
          )}
          aria-label={`Show classes for ${summary}`}
        >
          <ListFilter />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Show classes for
        </DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={all}
          onSelect={keepOpen}
          onCheckedChange={() => {
            onChange(all ? [...(sameSet(initial, allIds) ? [] : initial)] : allIds)
          }}
        >
          All
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {choices.map((s) => (
          <DropdownMenuCheckboxItem
            key={s.id}
            checked={picked.includes(s.id)}
            onSelect={keepOpen}
            onCheckedChange={(checked) => {
              onChange(checked ? [...picked, s.id] : picked.filter((id) => id !== s.id))
            }}
          >
            {s.name}
            {s.id === mySection?.id && <span className="text-muted-foreground"> · you</span>}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
