import {
  CalendarClock,
  CircleX,
  Clock,
  DoorOpen,
  Minus,
  PencilLine,
  Plus,
  type LucideIcon,
} from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { DatePicker } from '@/components/DatePicker'
import { bareInput, FieldRow } from '@/components/FieldRow'
import { ScrollFade } from '@/components/ScrollFade'
import { TimePicker } from '@/components/TimePicker'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import type { ClassChangeInput } from '@/features/calendar/api/calendar'
import { OccurrenceHeader } from '@/features/calendar/components/OccurrenceHeader'
import {
  useClearClassChange,
  useSetClassChange,
} from '@/features/calendar/hooks/useCalendarMutations'
import { changeLabel, type Occurrence } from '@/features/calendar/model'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import { formatClock, formatDayLong, toMinutes, toTimeValue } from '@/lib/time'
import { cn } from '@/lib/utils'

type Kind = ClassChangeInput['kind']
const KINDS: { value: Kind; label: string; icon: LucideIcon }[] = [
  { value: 'cancelled', label: 'Cancelled', icon: CircleX },
  { value: 'room_changed', label: 'New room', icon: DoorOpen },
  { value: 'late', label: 'Late', icon: Clock },
  { value: 'rescheduled', label: 'Rescheduled', icon: CalendarClock },
]
const LATE_STEP = 5
const LATE_MAX = 180

type ClassChangeDialogProps = {
  classroomId: string
  occurrence: Occurrence | null
  weekStart: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** A CR marks one class on one date: cancelled, a new room, late, or moved to another time. */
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

/** The kind of change a class already has, as the form's choice. */
function kindOf(change: Occurrence['change']): Kind | null {
  switch (change?.kind) {
    case 'cancelled':
      return 'cancelled'
    case 'room':
      return 'room_changed'
    case 'late':
      return 'late'
    case 'moved':
    case 'rescheduled':
      return 'rescheduled'
    default:
      return null
  }
}

function ChangeForm({
  classroomId,
  occurrence: o,
  slotId,
  weekStart,
  onDone,
}: {
  classroomId: string
  occurrence: Occurrence
  slotId: string
  weekStart: number
  onDone: () => void
}) {
  const change = o.change
  // The change lives on the class's original date, even for the copy at its new time.
  const from = change?.kind === 'rescheduled' ? change : { date: o.date, start: o.start ?? 0 }
  const to = change?.kind === 'moved' ? change : { date: o.date, start: o.start ?? 0 }
  const length = (o.end ?? 0) - (o.start ?? 0)
  const holiday = change?.kind === 'cancelled' && change.holiday !== null
  const editable = !holiday && change?.kind !== 'tentative'

  const [kind, setKind] = useState<Kind | null>(kindOf(change))
  const [room, setRoom] = useState(change?.kind === 'room' ? change.room : '')
  const [late, setLate] = useState(change?.kind === 'late' ? change.minutes : 15)
  const [date, setDate] = useState(to.date)
  const [start, setStart] = useState(toTimeValue(to.start))
  const [note, setNote] = useState(o.changeNote ?? '')

  const save = useSetClassChange(classroomId)
  const clear = useClearClassChange()

  const end = toMinutes(start) + length
  const valid =
    kind === 'room_changed'
      ? room.trim() !== ''
      : kind === 'rescheduled'
        ? end < 24 * 60 && (date !== from.date || toMinutes(start) !== from.start)
        : kind !== null

  const input = (): ClassChangeInput | null => {
    const withNote = { note: note.trim() || null }
    switch (kind) {
      case null:
        return null
      case 'cancelled':
        return { kind, ...withNote }
      case 'room_changed':
        return { kind, new_room: room.trim(), ...withNote }
      case 'late':
        return { kind, late_minutes: late, ...withNote }
      case 'rescheduled':
        return { kind, new_date: date, new_start: start, new_end: toTimeValue(end), ...withNote }
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = input()
    if (!valid || !next) return
    save.mutate(
      { slotId, date: from.date, change: next },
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
      { slotId, date: from.date },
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

  /** What a picked change still needs, at the end of its row. */
  const detail: Record<Kind, React.ReactNode> = {
    cancelled: null,
    room_changed: (
      <input
        aria-label="New room"
        placeholder="7C05"
        value={room}
        maxLength={40}
        onChange={(e) => {
          setRoom(e.target.value)
        }}
        className={cn(bareInput, 'w-24 text-right font-semibold')}
      />
    ),
    late: (
      <span className="flex items-center gap-1">
        <LateStep
          icon={Minus}
          label="Less late"
          disabled={late <= LATE_STEP}
          onClick={() => {
            setLate(late - LATE_STEP)
          }}
        />
        <span className="min-w-12 text-center font-semibold tabular-nums" aria-live="polite">
          {late} min
        </span>
        <LateStep
          icon={Plus}
          label="Later"
          disabled={late >= LATE_MAX}
          onClick={() => {
            setLate(late + LATE_STEP)
          }}
        />
      </span>
    ),
    rescheduled: null,
  }

  return (
    <form onSubmit={submit} className="flex max-h-[calc(90dvh-3rem)] flex-col gap-4">
      <div className="space-y-2">
        <OccurrenceHeader occurrence={o} />
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatDayLong(o.date)}, {formatClock(o.start ?? 0)}
        </p>
      </div>

      {editable ? (
        <ScrollFade>
          <div role="radiogroup" aria-label="What changed" className="-mx-3">
            {KINDS.map(({ value, label, icon: Icon }) => {
              const picked = value === kind
              return (
                <div
                  key={value}
                  className={cn(
                    'rounded-lg px-3 text-sm transition-colors',
                    picked ? 'bg-selected' : 'text-muted-foreground hover:bg-hover',
                  )}
                >
                  <div className="flex min-h-control items-center gap-3">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      onClick={() => {
                        setKind(value)
                      }}
                      className="flex h-control flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <Icon
                        className={cn('size-4 shrink-0', picked && 'text-accent')}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {label}
                    </button>
                    {picked && detail[value]}
                  </div>
                  {picked && value === 'rescheduled' && (
                    <div className="flex flex-wrap items-center gap-x-4 pb-1 pl-7 font-semibold">
                      <DatePicker
                        bare
                        aria-label="New date"
                        value={date}
                        weekStart={weekStart}
                        onChange={setDate}
                      />
                      <TimePicker
                        bare
                        aria-label="New start"
                        value={start}
                        onChange={setStart}
                        aria-invalid={end >= 24 * 60}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <FieldRow icon={PencilLine} className="mt-3">
            <input
              aria-label="Note"
              placeholder="Add a note"
              value={note}
              maxLength={500}
              onChange={(e) => {
                setNote(e.target.value)
              }}
              className={bareInput}
            />
          </FieldRow>
        </ScrollFade>
      ) : (
        <p className="text-sm text-muted-foreground">{changeLabel(change)}</p>
      )}

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '42501': 'Only moderators and admins can change classes.',
            '23514': 'Check the details and try again.',
          })}
        </p>
      )}

      {editable && (
        <DialogFooter className="flex-row justify-end sm:justify-end">
          {change && (
            <Button type="button" variant="ghost" onClick={undo} loading={clear.isPending}>
              Undo change
            </Button>
          )}
          <Button type="submit" disabled={!valid} loading={save.isPending}>
            {change ? 'Save' : 'Post'}
          </Button>
        </DialogFooter>
      )}
    </form>
  )
}

function LateStep({
  icon: Icon,
  label,
  ...props
}: {
  icon: LucideIcon
  label: string
  disabled: boolean
  onClick: () => void
}) {
  return (
    <Button type="button" variant="ghost" size="icon-sm" aria-label={label} {...props}>
      <Icon />
    </Button>
  )
}
