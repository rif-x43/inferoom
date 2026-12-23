import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { useSetMySection } from '@/features/routine/hooks/useSchedule'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

type SectionBadgeProps = {
  classroomId: string
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
}

/**
 * The member's section as a badge ("A2"). Tapping it lists what they can be in: lab
 * groups stand in for the section they split (A1 and A2, not A); a section without lab
 * groups is listed as itself.
 */
export function SectionBadge({ classroomId, sections, mySection }: SectionBadgeProps) {
  const pick = useSetMySection(classroomId)
  const choices = sortSections(sections).filter(
    (s) => !sections.some((child) => child.parent_id === s.id),
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Badge variant="outline" asChild>
          <button
            type="button"
            className={cn('cursor-pointer hover:bg-hover', !mySection && 'text-accent')}
            aria-label={
              mySection ? `${sectionLabel(mySection)}. Change section` : 'Select your section'
            }
          >
            {mySection ? mySection.name : 'Select section'}
          </button>
        </Badge>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Your section
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={mySection?.id ?? ''}
          onValueChange={(id) => {
            const section = sections.find((s) => s.id === id)
            if (!section || pick.isPending) return
            pick.mutate(id, {
              onSuccess: () => toast.success(`You're in ${sectionLabel(section)}`),
              onError: (error) => toast.error(errorMessage(error)),
            })
          }}
        >
          {choices.map((s) => (
            <DropdownMenuRadioItem key={s.id} value={s.id}>
              {s.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
