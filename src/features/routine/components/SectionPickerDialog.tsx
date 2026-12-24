import { ArrowLeft, Check, ChevronRight, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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

/**
 * Members pick their section, then its lab group (or skip it). Saved for them across devices.
 * The content unmounts when the dialog closes, so it always reopens on the first step.
 */
export function SectionPickerDialog({ open, onOpenChange, ...props }: SectionPickerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-sm">
        <PickerSteps
          {...props}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function PickerSteps({
  classroomId,
  sections,
  mySectionId,
  onDone,
}: Omit<SectionPickerDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const pick = useSetMySection(classroomId)
  const [parentId, setParentId] = useState<string | null>(null)

  const sorted = sortSections(sections)
  const groupsOf = (id: string) => sorted.filter((s) => s.parent_id === id)
  const mine = sections.find((s) => s.id === mySectionId)
  const parent = sections.find((s) => s.id === parentId)

  const save = (section: ScheduleSection) => {
    pick.mutate(section.id, {
      onSuccess: () => {
        toast.success(`You're in ${sectionLabel(section)}`)
        onDone()
      },
      onError: (error) => toast.error(errorMessage(error)),
    })
  }

  const choose = (section: ScheduleSection) => {
    if (!section.parent_id && groupsOf(section.id).length > 0) setParentId(section.id)
    else save(section)
  }

  const options = parent ? groupsOf(parent.id) : sorted.filter((s) => !s.parent_id)

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl">
          {parent ? 'Which lab group?' : 'Which section are you in?'}
        </DialogTitle>
        <DialogDescription>
          {parent
            ? `In Section ${parent.name}. Skip if you don't have a lab group.`
            : "You'll see whole-batch classes plus your own."}
        </DialogDescription>
      </DialogHeader>
      <ul className="space-y-2">
        {options.map((section) => {
          // A section counts as current when you're in it or in one of its lab groups.
          const current = section.id === mySectionId || (!parent && mine?.parent_id === section.id)
          const saving = pick.isPending && pick.variables === section.id
          const next = !parent && groupsOf(section.id).length > 0
          return (
            <li key={section.id}>
              <button
                type="button"
                disabled={pick.isPending}
                onClick={() => {
                  choose(section)
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left font-semibold transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60',
                  current ? 'border-primary bg-primary/10' : 'bg-card',
                )}
              >
                {sectionLabel(section)}
                <span className="flex items-center gap-2">
                  {current && <Check className="size-4 text-accent" />}
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    next && <ChevronRight className="size-4 text-muted-foreground" />
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {parent && (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            disabled={pick.isPending}
            onClick={() => {
              setParentId(null)
            }}
          >
            <ArrowLeft />
            Back
          </Button>
          <Button
            variant="outline"
            disabled={pick.isPending}
            onClick={() => {
              save(parent)
            }}
          >
            {pick.isPending && pick.variables === parent.id && <Loader2 className="animate-spin" />}
            Skip
          </Button>
        </div>
      )}
    </>
  )
}
