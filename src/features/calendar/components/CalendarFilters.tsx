import { ListFilter, Users } from 'lucide-react'
import { FilterMenu } from '@/components/FilterMenu'
import {
  DropdownMenuLabel,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import type { CalendarFilter } from '@/features/calendar/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { cn } from '@/lib/utils'

const KIND_OPTIONS = [
  { value: 'all', label: 'Everything' },
  { value: 'exams', label: 'Exams' },
  { value: 'deadlines', label: 'Deadlines' },
  { value: 'changes', label: 'Changes' },
  { value: 'events', label: 'Events' },
] as const satisfies readonly { value: CalendarFilter; label: string }[]

/** What the month grid shows: everything, or only exams, deadlines, changes or events. */
export function KindFilter({
  value,
  onChange,
}: {
  value: CalendarFilter
  onChange: (value: CalendarFilter) => void
}) {
  const current = KIND_OPTIONS.find((o) => o.value === value) ?? KIND_OPTIONS[0]
  return (
    <FilterMenu
      icon={<ListFilter />}
      label={`Show: ${current.label}`}
      heading="Show on the calendar"
      active={value !== 'all'}
      value={value}
      onChange={(next) => {
        const option = KIND_OPTIONS.find((o) => o.value === next)
        if (option) onChange(option.value)
      }}
    >
      {KIND_OPTIONS.map((o) => (
        <DropdownMenuRadioItem key={o.value} value={o.value}>
          {o.label}
        </DropdownMenuRadioItem>
      ))}
    </FilterMenu>
  )
}

/** A choice drawn as a pill; filled while it's the one shown. */
const pill =
  'min-h-8 justify-center rounded-full border px-3 py-1 data-[state=checked]:border-primary data-[state=checked]:bg-primary/15 data-[state=checked]:font-semibold data-[state=checked]:text-foreground'

/**
 * Whose classes the calendar holds: mine, every section's, or one section or lab group. Each
 * section is a row of pills, the section first and its lab groups after it.
 */
export function WhoseFilter({
  sections,
  mySection,
  value,
  initial,
  onChange,
}: {
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
  value: SectionFilter
  /** The starting choice; the icon turns indigo away from it. */
  initial: SectionFilter
  onChange: (value: SectionFilter) => void
}) {
  const named = sections.find((s) => s.id === value)
  const current =
    value === 'mine'
      ? `my classes${mySection ? ` (${mySection.name})` : ''}`
      : value === 'all'
        ? 'all sections'
        : named && sectionLabel(named)
  const rows = sortSections(sections)
    .filter((s) => !s.parent_id)
    .map((parent) => [parent, ...sortSections(sections).filter((s) => s.parent_id === parent.id)])

  return (
    <FilterMenu
      icon={<Users />}
      label={`Classes for ${current ?? 'all sections'}`}
      heading="Show classes for"
      active={value !== initial}
      value={value}
      onChange={onChange}
    >
      <div className="grid grid-cols-2 gap-2 px-2 pb-2">
        <DropdownMenuRadioItem
          value="mine"
          indicator={false}
          className={cn(pill, 'gap-1 px-2 whitespace-nowrap')}
        >
          Mine{mySection && <span className="text-muted-foreground">· {mySection.name}</span>}
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="all" indicator={false} className={pill}>
          All
        </DropdownMenuRadioItem>
      </div>
      {rows.length > 0 && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            One section or lab group
          </DropdownMenuLabel>
          <div className="space-y-2 px-2 pb-2">
            {rows.map((row) => (
              <div key={row[0]?.id} className="flex flex-wrap gap-2">
                {row.map((s) => (
                  <DropdownMenuRadioItem
                    key={s.id}
                    value={s.id}
                    indicator={false}
                    aria-label={sectionLabel(s)}
                    className={cn(pill, 'min-w-12', !s.parent_id && 'font-semibold')}
                  >
                    {s.name}
                  </DropdownMenuRadioItem>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </FilterMenu>
  )
}
