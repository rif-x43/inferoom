import { ListFilter, Users } from 'lucide-react'
import { FilterMenu } from '@/components/FilterMenu'
import { DropdownMenuRadioItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import type { CalendarFilter } from '@/features/calendar/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { sectionLabel, sortSections } from '@/features/routine/model'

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

/** Whose classes the calendar holds: mine, every section, or one section. */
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
  const mine = mySection ? `My classes (${mySection.name})` : 'My classes (whole batch)'
  const named = sections.find((s) => s.id === value)
  const current = value === 'mine' ? mine : value === 'all' ? 'All sections' : named?.name
  return (
    <FilterMenu
      icon={<Users />}
      label={`Classes for: ${current ?? 'All sections'}`}
      heading="Show classes for"
      active={value !== initial}
      value={value}
      onChange={onChange}
    >
      <DropdownMenuRadioItem value="mine">{mine}</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="all">All sections</DropdownMenuRadioItem>
      <DropdownMenuSeparator />
      {sortSections(sections).map((s) => (
        <DropdownMenuRadioItem key={s.id} value={s.id}>
          {sectionLabel(s)}
        </DropdownMenuRadioItem>
      ))}
    </FilterMenu>
  )
}
