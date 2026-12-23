import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { sectionLabel, sortSections } from '@/features/routine/model'

type SectionFilterSelectProps = {
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
  value: SectionFilter
  onChange: (value: SectionFilter) => void
}

/** Whose classes to show: mine, every section, or one section. */
export function SectionFilterSelect({
  sections,
  mySection,
  value,
  onChange,
}: SectionFilterSelectProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-44 rounded-full sm:w-48" aria-label="Show classes for">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="mine">
          {mySection ? `My classes (${mySection.name})` : 'My classes (whole batch)'}
        </SelectItem>
        <SelectItem value="all">All sections</SelectItem>
        {sortSections(sections).map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {sectionLabel(s)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
