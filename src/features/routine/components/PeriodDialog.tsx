import { Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { SegmentedControl } from '@/components/SegmentedControl'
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
import { useUpdateRoutinePeriod } from '@/features/routine/hooks/useSchedule'
import { dbErrorMessage } from '@/lib/errors'

const PRESETS = ['30', '50', '60'] as const
type Choice = (typeof PRESETS)[number] | 'custom'

const OPTIONS = [
  { value: '30', label: '30 min' },
  { value: '50', label: '50 min' },
  { value: '60', label: '1 hour' },
  { value: 'custom', label: 'Custom' },
] as const

const MIN = 10
const MAX = 240

type PeriodDialogProps = {
  classroomId: string
  period: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PeriodDialog({ open, onOpenChange, ...props }: PeriodDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <PeriodForm
          {...props}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function PeriodForm({
  classroomId,
  period,
  onDone,
}: Omit<PeriodDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const preset = PRESETS.find((p) => Number(p) === period)
  const [choice, setChoice] = useState<Choice>(preset ?? 'custom')
  const [custom, setCustom] = useState(String(period))
  const update = useUpdateRoutinePeriod(classroomId)

  const minutes = choice === 'custom' ? Number(custom) : Number(choice)
  const error =
    !Number.isInteger(minutes) || minutes < MIN || minutes > MAX
      ? `Use whole minutes from ${String(MIN)} to ${String(MAX)}.`
      : null
  const dirty = minutes !== period

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (error || !dirty) return
    update.mutate(minutes, {
      onSuccess: () => {
        toast.success(`Class period set to ${String(minutes)} min`)
        onDone()
      },
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">Class period</DialogTitle>
        <DialogDescription>
          How long one period runs. The week view draws a line at each one, counted from your
          earliest class, so the lines meet your real class times.
        </DialogDescription>
      </DialogHeader>
      <SegmentedControl
        label="Period length"
        options={OPTIONS}
        value={choice}
        onChange={setChoice}
      />
      {choice === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="period-minutes">Minutes</Label>
          <Input
            id="period-minutes"
            type="number"
            inputMode="numeric"
            min={MIN}
            max={MAX}
            step={1}
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value)
            }}
            aria-invalid={error !== null}
            className="w-32"
            required
          />
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {update.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(update.error, {
            '23514': `Use whole minutes from ${String(MIN)} to ${String(MAX)}.`,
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
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}
