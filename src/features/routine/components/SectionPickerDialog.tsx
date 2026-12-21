import { Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { useSetMySection } from '@/features/routine/hooks/useSchedule'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

type SectionPickerDialogProps = {
  classroomId: string
  sections: ScheduleSection[]
  mySectionId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Members pick the section (or lab group) they're in. Saved for them across devices. */
export function SectionPickerDialog({
  classroomId,
  sections,
  mySectionId,
  open,
  onOpenChange,
}: SectionPickerDialogProps) {
  const pick = useSetMySection(classroomId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">Which section are you in?</DialogTitle>
          <DialogDescription>
            Pick your lab group if you have one. You'll see whole-batch classes plus your own.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {sortSections(sections).map((section) => {
            const current = section.id === mySectionId
            const saving = pick.isPending && pick.variables === section.id
            return (
              <li key={section.id} className={cn(section.parent_id && 'pl-6')}>
                <button
                  type="button"
                  disabled={pick.isPending}
                  onClick={() => {
                    pick.mutate(section.id, {
                      onSuccess: () => {
                        toast.success(`You're in ${sectionLabel(section)}`)
                        onOpenChange(false)
                      },
                      onError: (error) => toast.error(errorMessage(error)),
                    })
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left font-medium transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60',
                    current ? 'border-primary bg-primary/10' : 'bg-card',
                  )}
                >
                  {sectionLabel(section)}
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    current && <Check className="size-4 text-accent" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
