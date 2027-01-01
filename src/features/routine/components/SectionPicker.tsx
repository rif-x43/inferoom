import { useId } from 'react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { useMySection, useSchedule, useSetMySection } from '@/features/routine/hooks/useSchedule'
import { leafSections, sectionLabel } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

/**
 * "Your section" in the classroom menu: one pill per section you can be in (lab groups stand
 * in for the section they split). Renders nothing in a classroom without sections.
 */
export function SectionPicker({ classroomId }: { classroomId: string }) {
  const labelId = useId()
  const schedule = useSchedule(classroomId)
  const mySection = useMySection(classroomId)
  const pick = useSetMySection(classroomId)

  if (schedule.isLoadingError || mySection.isLoadingError) return null
  const loading = schedule.isPending || mySection.isPending
  const choices = loading ? [] : leafSections(schedule.data.sections)
  if (!loading && choices.length === 0) return null
  // The tapped pill lights up at once, before the save comes back.
  const selected = pick.isPending ? pick.variables : mySection.data

  return (
    <section className="space-y-2 px-2">
      <h3 id={labelId} className="text-sm font-semibold text-muted-foreground">
        Your section
      </h3>
      {loading ? (
        <Skeleton className="h-control w-full rounded-full" />
      ) : (
        <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
          {choices.map((s) => {
            const active = s.id === selected
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={sectionLabel(s)}
                disabled={pick.isPending}
                onClick={() => {
                  if (active) return
                  pick.mutate(s.id, {
                    onSuccess: () => toast.success(`You're in ${sectionLabel(s)}`),
                    onError: (error) => toast.error(errorMessage(error)),
                  })
                }}
                className={cn(
                  'h-control min-w-14 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-default',
                  active
                    ? 'border-accent/40 bg-selected text-foreground'
                    : 'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
                )}
              >
                {s.name}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
