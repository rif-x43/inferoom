import { ListFilter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { cn } from '@/lib/utils'

type SectionFilterMenuProps = {
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
  value: SectionFilter
  onChange: (value: SectionFilter) => void
}

/** Whose classes to show, behind an icon. It turns indigo when it shows anything but mine. */
export function SectionFilterMenu({
  sections,
  mySection,
  value,
  onChange,
}: SectionFilterMenuProps) {
  const mine = mySection ? `My classes (${mySection.name})` : 'My classes (whole batch)'
  const current =
    value === 'mine'
      ? mine
      : value === 'all'
        ? 'All sections'
        : sectionLabel(sections.find((s) => s.id === value) ?? { name: '', parent_id: null })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(value === 'mine' ? 'text-muted-foreground' : 'bg-hover text-accent')}
          aria-label={`Show classes: ${current}`}
        >
          <ListFilter />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Show classes for
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          <DropdownMenuRadioItem value="mine">{mine}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="all">All sections</DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {sortSections(sections).map((s) => (
            <DropdownMenuRadioItem key={s.id} value={s.id}>
              {sectionLabel(s)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
