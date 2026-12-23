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
import type { ClassChangeInput } from '@/features/calendar/api/calendar'
import {
  useClearClassChange,
  useSetClassChange,
} from '@/features/calendar/hooks/useCalendarMutations'
import { changeLabel, type Occurrence } from '@/features/calendar/model'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import { formatClock, formatDayShort } from '@/lib/time'
import { cn } from '@/lib/utils'

const KINDS = [
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'room_changed', label: 'Room change' },
  { value: 'late', label: 'Late' },
] as const
type Kind = (typeof KINDS)[number]['value']
const LATE_STEPS = [5, 10, 15, 20, 30, 45, 60]
const NOTE_PLACEHOLDER: Record<Kind, string> = {
  cancelled: 'Sir is at a seminar',
  room_changed: 'Projector broken in 7B01',
  late: 'Previous class is running over',
}

type ClassChangeDialogProps = {
  classroomId: string
  occurrence: Occurrence | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** A CR marks one class on one date: cancelled, a new room, or starting late. */
export function ClassChangeDialog({
  occurrence,
  open,
  onOpenChange,
  ...props
}: ClassChangeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {occurrence?.slotId && (
          <ChangeForm
            {...props}
            occurrence={occurrence}
            slotId={occurrence.slotId}
            onDone={() => {
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ChangeForm({
  classroomId,
  occurrence: o,
  slotId,
  onDone,
}: {
  classroomId: string
  occurrence: Occurrence
  slotId: string
  onDone: () => void
}) {
  const change = o.change
  // The exception lives on the class's original date, even for the moved-in copy.
  const originalDate = change?.kind === 'rescheduled' ? change.date : o.date
  const moved = change?.kind === 'moved' || change?.kind === 'rescheduled'
  const holiday = change?.kind === 'cancelled' && change.holiday !== null
  const editable = change === null || (!moved && !holiday && change.kind !== 'tentative')

  const [kind, setKind] = useState<Kind>(
    change?.kind === 'room' ? 'room_changed' : change?.kind === 'late' ? 'late' : 'cancelled',
  )
  const [room, setRoom] = useState(change?.kind === 'room' ? change.room : '')
  const [late, setLate] = useState(change?.kind === 'late' ? change.minutes : 15)
  const [note, setNote] = useState(o.changeNote ?? '')

  const save = useSetClassChange(classroomId)
  const clear = useClearClassChange()
  const valid = kind !== 'room_changed' || room.trim() !== ''

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    const trimmedNote = note.trim() || null
    const input: ClassChangeInput =
      kind === 'room_changed'
        ? { kind, new_room: room.trim(), note: trimmedNote }
        : kind === 'late'
          ? { kind, late_minutes: late, note: trimmedNote }
          : { kind, note: trimmedNote }
    save.mutate(
      { slotId, date: o.date, change: input },
      {
        onSuccess: () => {
          toast.success('Change posted')
          onDone()
        },
      },
    )
  }

  const undo = () => {
    clear.mutate(
      { slotId, date: originalDate },
      {
        onSuccess: () => {
          toast.success('Back to the usual routine')
          onDone()
        },
        onError: (error) => {
          toast.error(errorMessage(error))
        },
      },
    )
  }

  const heading = `${o.course?.code ?? o.title} · ${formatDayShort(o.date)}, ${formatClock(o.start ?? 0)}`

  if (!editable) {
    return (
      <div className="space-y-5">
        <DialogHeader>
          <DialogTitle className="text-xl">{heading}</DialogTitle>
          <DialogDescription>
            {holiday
              ? 'This class is off for a holiday. Edit the holiday to change that.'
              : `${changeLabel(change)}. Undo it to put the class back in its usual slot.`}
          </DialogDescription>
        </DialogHeader>
        {moved && (
          <DialogFooter>
            <Button variant="outline" onClick={undo} disabled={clear.isPending}>
              {clear.isPending && <Loader2 className="animate-spin" />}
              Undo the move
            </Button>
          </DialogFooter>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">{heading}</DialogTitle>
        <DialogDescription>Only this date changes. The routine stays the same.</DialogDescription>
      </DialogHeader>

      <SegmentedControl label="What changed" options={KINDS} value={kind} onChange={setKind} />

      {kind === 'room_changed' && (
        <div className="space-y-2">
          <Label htmlFor="change-room">New room</Label>
          <Input
            id="change-room"
            placeholder="7C05"
            value={room}
            maxLength={40}
            onChange={(e) => {
              setRoom(e.target.value)
            }}
            required
          />
        </div>
      )}

      {kind === 'late' && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Starts late by</legend>
          <div className="flex flex-wrap gap-2">
            {LATE_STEPS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={late === m}
                onClick={() => {
                  setLate(m)
                }}
                className={cn(
                  'h-8 cursor-pointer rounded-full border px-3 text-sm tabular-nums transition-colors',
                  late === m
                    ? 'border-transparent bg-selected font-semibold'
                    : 'text-muted-foreground hover:bg-hover',
                )}
              >
                {m} min
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="space-y-2">
        <Label htmlFor="change-note">
          Note <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="change-note"
          placeholder={NOTE_PLACEHOLDER[kind]}
          value={note}
          maxLength={500}
          onChange={(e) => {
            setNote(e.target.value)
          }}
        />
      </div>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '42501': 'Only moderators and admins can change classes.',
            '23514': 'Check the details and try again.',
          })}
        </p>
      )}

      <DialogFooter className="gap-2 sm:justify-between">
        {change ? (
          <Button type="button" variant="ghost" onClick={undo} disabled={clear.isPending}>
            {clear.isPending && <Loader2 className="animate-spin" />}
            Remove change
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={!valid || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {change ? 'Save change' : 'Post change'}
        </Button>
      </DialogFooter>
    </form>
  )
}
