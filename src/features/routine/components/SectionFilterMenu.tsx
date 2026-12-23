import { ChevronDown, ListFilter } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { leafSections, legendHue, toneClasses } from '@/features/routine/model'

type SectionFilterMenuProps = {
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
  /** Ticked lab groups (or sections without groups). Whole-batch classes always show. */
  picked: readonly string[]
  /** What "All" falls back to when it is unticked: the member's own group. */
  initial: readonly string[]
  onChange: (picked: string[]) => void
}

/** Pills the button shows before it sums up the rest as "+N". */
const MAX_PILLS = 4

/**
 * Whose classes to show. The button wears the shown groups as pills in their colours, so
 * it doubles as the grid's legend; the menu ticks All or any mix of groups.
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
  const shown = choices.filter((s) => picked.includes(s.id))
  const pills = shown.length > MAX_PILLS ? shown.slice(0, MAX_PILLS - 1) : shown
  const more = shown.length - pills.length
  const summary = all
    ? 'all groups'
    : shown.length > 0
      ? shown.map((s) => s.name).join(', ')
      : 'whole batch only'
  // Keeps the menu open so several boxes can be ticked in a row.
  const keepOpen = (event: Event) => {
    event.preventDefault()
  }
  const swatch = (s: ScheduleSection, className: string) =>
    toneClasses('live', { group: legendHue(sections, picked, s.id), label: null }, 1).concat(
      ' ',
      className,
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-9 cursor-pointer items-center gap-1 rounded-full px-1 text-muted-foreground transition-colors outline-none hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-hover"
        aria-label={`Show classes for ${summary}`}
      >
        {pills.length === 0 ? (
          <ListFilter className="mx-1 size-4" />
        ) : (
          pills.map((s) => (
            <span
              key={s.id}
              className={swatch(s, 'rounded-full px-2 text-xs leading-6 font-semibold max-sm:px-1')}
            >
              {s.name}
            </span>
          ))
        )}
        {more > 0 && (
          <span className="rounded-full bg-muted px-2 text-xs leading-6 font-semibold text-foreground tabular-nums">
            +{more}
          </span>
        )}
        <ChevronDown className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Show classes for
        </DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={all}
          onSelect={keepOpen}
          onCheckedChange={() => {
            onChange(all ? [...(initial.length === allIds.length ? [] : initial)] : allIds)
          }}
        >
          All groups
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
            <span className={swatch(s, 'size-3 shrink-0 rounded-full')} aria-hidden="true" />
            {s.name}
            {s.id === mySection?.id && <span className="text-muted-foreground">· you</span>}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
