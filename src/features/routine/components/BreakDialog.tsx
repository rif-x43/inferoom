import { Calendar } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
import { DatePicker } from '@/components/DatePicker'
import { bareInput, FieldRow } from '@/components/FieldRow'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Break } from '@/features/calendar/api/calendar'
import { useDeleteEvent, useSaveEvent } from '@/features/calendar/hooks/useCalendarMutations'
import type { Schedule } from '@/features/routine/api/schedule'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import { addDays, daysBetween, zonedToIso } from '@/lib/time'
import { cn } from '@/lib/utils'

/** The usual ones, with how long they tend to run; the dates stay editable. */
const USUAL = [
  { title: 'Mid PL', days: 7 },
  { title: 'Mid exam', days: 8 },
  { title: 'Final PL', days: 21 },
  { title: 'Final exam', days: 24 },
  { title: 'Semester break', days: 14 },
]

/** The database keeps calendar items to 62 days. */
const MAX_DAYS = 62

/** A new break from a day, or one to edit. */
export type BreakDraft = { from: string; taken: string[] } | { existing: Break }

type BreakDialogProps = {
  classroomId: string
  schedule: Schedule
  draft: BreakDraft | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function BreakDialog({ draft, open, onOpenChange, ...props }: BreakDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {draft && (
          <BreakForm
            {...props}
            draft={draft}
            onDone={() => {
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function BreakForm({
  classroomId,
  schedule,
  draft,
  onDone,
}: Omit<BreakDialogProps, 'open' | 'onOpenChange' | 'draft'> & {
  draft: BreakDraft
  onDone: () => void
}) {
  const existing = 'existing' in draft ? draft.existing : undefined
  const firstDay = 'existing' in draft ? draft.existing.from : draft.from
  const usual = 'existing' in draft ? [] : USUAL.filter((b) => !draft.taken.includes(b.title))

  const [title, setTitle] = useState(existing?.title ?? '')
  const [from, setFrom] = useState(firstDay)
  const [to, setTo] = useState(existing?.to ?? addDays(firstDay, 6))
  const save = useSaveEvent(classroomId)
  const remove = useDeleteEvent()

  const days = daysBetween(from, to) + 1
  const error =
    days < 2
      ? 'A break is at least 2 days. Add a single day off in the calendar.'
      : days > MAX_DAYS
        ? `At most ${String(MAX_DAYS)} days.`
        : null
  const valid = title.trim() !== '' && !error

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: existing?.id,
        input: {
          kind: 'holiday',
          title: title.trim(),
          notes: existing?.notes ?? null,
          course_id: null,
          section_id: null,
          all_day: true,
          // All-day items store local midnight of the first and last day.
          starts_at: zonedToIso(from, 0, schedule.timezone),
          ends_at: zonedToIso(to, 0, schedule.timezone),
          location: null,
        },
      },
      {
        onSuccess: () => {
          toast.success(existing ? 'Saved' : 'Break added')
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader className="gap-1 text-left">
        <DialogTitle className="sr-only">{existing ? 'Edit break' : 'Add a break'}</DialogTitle>
        <DialogDescription className="text-xs">No classes on these days</DialogDescription>
        <input
          aria-label="Name"
          placeholder="Name"
          value={title}
          maxLength={120}
          onChange={(e) => {
            setTitle(e.target.value)
          }}
          required
          className={cn(bareInput, 'text-xl font-semibold tracking-tight [--line-y:1rem]')}
        />
      </DialogHeader>

      {usual.length > 0 && (
        <div role="group" aria-label="Usual breaks" className="flex flex-wrap gap-2">
          {usual.map((b) => (
            <button
              key={b.title}
              type="button"
              aria-pressed={title === b.title}
              onClick={() => {
                setTitle(b.title)
                setTo(addDays(from, b.days - 1))
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-sm transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                title === b.title && 'border-primary bg-primary/10',
              )}
            >
              {b.title}
            </button>
          ))}
        </div>
      )}

      <div>
        <FieldRow icon={Calendar}>
          <DatePicker
            bare
            aria-label="First day"
            value={from}
            weekStart={schedule.week_start}
            onChange={(next) => {
              // Moving the start moves the whole break.
              setTo(addDays(to, daysBetween(from, next)))
              setFrom(next)
            }}
          />
          <span className="flex items-center gap-2">
            <span aria-hidden="true">–</span>
            <DatePicker
              bare
              aria-label="Last day"
              value={to}
              min={from}
              weekStart={schedule.week_start}
              onChange={setTo}
              aria-invalid={error !== null}
            />
          </span>
        </FieldRow>
        <p className={cn('pl-7 text-sm', error ? 'text-destructive' : 'text-muted-foreground')}>
          {error ?? `${String(days)} days`}
        </p>
      </div>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '42501': 'Only moderators and admins can change breaks.',
          })}
        </p>
      )}

      <DialogFooter className="flex-row items-center justify-end sm:justify-end">
        {existing && (
          <div className="mr-auto -ml-2">
            <ConfirmDeleteButton
              iconOnly
              label="Delete"
              title={`Delete ${existing.title}?`}
              description="Classes on these days come back."
              pending={remove.isPending}
              onConfirm={() =>
                remove.mutateAsync(existing.id).then(
                  () => {
                    toast.success('Deleted')
                    onDone()
                  },
                  (error: unknown) => {
                    toast.error(errorMessage(error))
                    throw error
                  },
                )
              }
            />
          </div>
        )}
        <Button type="submit" disabled={!valid} loading={save.isPending}>
          {existing ? 'Save' : 'Add'}
        </Button>
      </DialogFooter>
    </form>
  )
}
