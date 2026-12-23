import type { ScheduleSection } from '@/features/routine/api/schedule'
import { leafSections, sectionFills } from '@/features/routine/model'
import { cn } from '@/lib/utils'

/** At most two groups at once: one to read, two to compare. */
export const MAX_PICKS = 2

type SectionChipsProps = {
  sections: ScheduleSection[]
  mySection: ScheduleSection | undefined
  /** Ticked groups, in tap order. Whole-batch classes always show. */
  picked: readonly string[]
  onChange: (picked: string[]) => void
}

/**
 * Whose classes to show, as one-tap chips: each lab group (or section without groups).
 * A third tap drops the first pick. With two picked, each chip wears its group's colour,
 * so the chips double as the legend for the grid.
 */
export function SectionChips({ sections, mySection, picked, onChange }: SectionChipsProps) {
  const choices = leafSections(sections)
  const comparing = picked.length === MAX_PICKS

  return (
    <div
      role="group"
      aria-label="Show classes for"
      className="flex [scrollbar-width:none] gap-1 overflow-x-auto"
    >
      {choices.map((s) => {
        const index = picked.indexOf(s.id)
        const on = index !== -1
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={on}
            aria-label={`${s.parent_id ? 'Lab group' : 'Section'} ${s.name}${s.id === mySection?.id ? ', yours' : ''}`}
            onClick={() => {
              onChange(
                on ? picked.filter((id) => id !== s.id) : [...picked, s.id].slice(-MAX_PICKS),
              )
            }}
            className={cn(
              'h-8 shrink-0 cursor-pointer rounded-full px-3 text-sm font-semibold tabular-nums transition-colors max-sm:px-2',
              !on && 'text-muted-foreground hover:bg-hover hover:text-foreground',
              on && (comparing ? sectionFills[index] : 'bg-selected text-foreground'),
            )}
          >
            {s.name}
          </button>
        )
      })}
    </div>
  )
}
