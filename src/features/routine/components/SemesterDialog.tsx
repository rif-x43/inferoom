import { Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { DateRange } from '@/features/routine/api/schedule'
import { useUpdateSemester } from '@/features/routine/hooks/useSchedule'
import { dbErrorMessage } from '@/lib/errors'
import { daysBetween } from '@/lib/time'

type SemesterDialogProps = {
  classroomId: string
  semester: DateRange
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SemesterDialog({ open, onOpenChange, ...props }: SemesterDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <SemesterForm
          {...props}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function SemesterForm({
  classroomId,
  semester,
  onDone,
}: Omit<SemesterDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const [from, setFrom] = useState(semester.from)
  const [to, setTo] = useState(semester.to)
  const update = useUpdateSemester(classroomId)

  const span = from && to ? daysBetween(from, to) : -1
  const error =
    span < 0 ? 'The last day is before the first.' : span > 400 ? 'That is over 400 days.' : null
  const dirty = from !== semester.from || to !== semester.to

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (error || !dirty) return
    update.mutate(
      { current: semester, next: { from, to } },
      {
        onSuccess: () => {
          toast.success('Semester dates updated')
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">Semester dates</DialogTitle>
        <DialogDescription>
          Moves every class that runs the full semester. Classes with their own dates keep them.
        </DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="semester-from">First day</Label>
          <Input
            id="semester-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
            }}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="semester-to">Last day</Label>
          <Input
            id="semester-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
            }}
            aria-invalid={error !== null}
            required
          />
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {update.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(update.error, {
            '23514':
              'Some classes would end before they start with these dates. Check classes that have their own dates.',
          })}
        </p>
      )}
      <DialogFooter>
        <Button
          type="submit"
          className="rounded-full"
          disabled={error !== null || !dirty || update.isPending}
        >
          {update.isPending && <Loader2 className="animate-spin" />}
          Save dates
        </Button>
      </DialogFooter>
    </form>
  )
}
