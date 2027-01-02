import { Fragment } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { leafSections, legendHue, togglePick, toneClasses } from '@/features/routine/model'
import { cn } from '@/lib/utils'

type GroupPickerProps = {
  sections: ScheduleSection[]
  /** Shown lab groups (or sections without groups). Whole-batch classes always show. */
  picked: readonly string[]
  /** The member's own group: showing just that is the normal state, so the icon stays quiet. */
  mine: string | null
  onChange: (picked: string[]) => void
}

/**
 * Whose classes show. The filter icon wears the picked groups' colours; it opens onto every
 * group on one line, sections apart, each tapped on or off while the routine changes behind it.
 */
export function GroupPicker({ sections, picked, mine, onChange }: GroupPickerProps) {
  const leaves = leafSections(sections)
  const shown = leaves.filter((s) => picked.includes(s.id))
  const hueOf = (id: string) => ({ group: legendHue(sections, picked, id), label: null })
  const hues = [...new Set(shown.map((s) => hueOf(s.id).group))]
  const filtered = shown.length > 1 || shown.some((s) => s.id !== mine)
  // Groups stay with their section; sections without groups sit together.
  const sets = new Map<string | null, ScheduleSection[]>()
  for (const s of leaves) sets.set(s.parent_id, [...(sets.get(s.parent_id) ?? []), s])

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground data-[state=open]:bg-hover"
          aria-label={`Showing ${shown.map((s) => s.name).join(', ') || 'whole batch'}`}
        >
          <FilterIcon hues={filtered ? hues : []} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        className="w-auto rounded-2xl bg-card/60 p-1 backdrop-blur-lg backdrop-saturate-150"
      >
        <div
          role="group"
          aria-label="Show classes for"
          className="flex max-w-[calc(100vw-3rem)] flex-wrap items-center gap-1"
        >
          {[...sets].map(([parent, groups], i) => (
            <Fragment key={parent}>
              {i > 0 && <span className="h-4 w-px bg-border-strong" aria-hidden="true" />}
              {groups.map((s) => {
                const on = picked.includes(s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      onChange(togglePick(picked, s.id))
                    }}
                    className={cn(
                      'h-8 min-w-8 cursor-pointer rounded-full px-1 text-xs transition-colors',
                      on
                        ? cn('font-semibold', toneClasses('live', hueOf(s.id)))
                        : 'text-muted-foreground hover:bg-hover hover:text-foreground',
                    )}
                  >
                    {s.name}
                  </button>
                )
              })}
            </Fragment>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** Lucide's list-filter, its lines split between the given group hues; plain without any. */
function FilterIcon({ hues }: { hues: number[] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke={hues.length > 0 ? 'url(#routine-groups)' : 'currentColor'}
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <linearGradient id="routine-groups" gradientUnits="userSpaceOnUse" x1="3" x2="21">
        {hues.flatMap((group, i) =>
          [i, i + 1].map((edge) => (
            <stop
              key={`${String(group)}-${String(edge)}`}
              offset={edge / hues.length}
              className={toneClasses('mark', { group, label: null })}
              style={{
                stopColor: 'oklch(var(--course-l) calc(var(--course-c) * 1.1) var(--tone-h))',
              }}
            />
          )),
        )}
      </linearGradient>
      <path d="M3 6h18M7 12h10M10 18h4" />
    </svg>
  )
}
