import { Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { EventInput } from '@/features/calendar/api/calendar'
import { useDeleteEvent, useSaveEvent } from '@/features/calendar/hooks/useCalendarMutations'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import { actualStart, isStruck, type Occurrence } from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { courseColorClasses, sectionLabel, sortSections } from '@/features/routine/model'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import { daysBetween, formatTime, toMinutes, toTimeValue, zonedToIso } from '@/lib/time'
import { cn } from '@/lib/utils'

const NONE = 'none'
const KINDS = [
  { value: 'exam', label: 'Exam' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'event', label: 'Event' },
  { value: 'holiday', label: 'Holiday' },
] as const
type Kind = EventInput['kind']

const placeholders: Record<Kind, string> = {
  exam: 'CT 2',
  deadline: 'Assignment 3',
  event: 'Industrial visit',
  holiday: 'Victory Day',
}

/** A new event on a date, or an existing one from the calendar. */
export type EventDraft = { date: string } | { occurrence: Occurrence }

type EventDialogProps = {
  classroomId: string
  schedule: Schedule
  draft: EventDraft | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EventDialog({ draft, open, onOpenChange, ...props }: EventDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {draft && (
          <EventForm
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

function EventForm({
  classroomId,
  schedule,
  draft,
  onDone,
}: Omit<EventDialogProps, 'open' | 'onOpenChange' | 'draft'> & {
  draft: EventDraft
  onDone: () => void
}) {
  const existing = 'occurrence' in draft ? draft.occurrence : undefined
  const startDate = existing?.date ?? ('date' in draft ? draft.date : '')

  const [kind, setKind] = useState<Kind>(
    existing && existing.kind !== 'class' ? existing.kind : 'exam',
  )
  const [title, setTitle] = useState(existing?.title ?? '')
  const [courseId, setCourseId] = useState(existing?.course?.id ?? NONE)
  const [sectionId, setSectionId] = useState(existing?.sectionId ?? NONE)
  const [date, setDate] = useState(startDate)
  const [endDate, setEndDate] = useState(existing?.endDate ?? startDate)
  const [allDay, setAllDay] = useState(existing ? existing.start === null : false)
  const [start, setStart] = useState(toTimeValue(existing?.start ?? 8 * 60))
  const [end, setEnd] = useState(toTimeValue(existing?.end ?? 8 * 60 + 50))
  // Deadlines fall due at a time on their day; an older all-day one starts at 11:59 PM.
  const [due, setDue] = useState(
    toTimeValue(
      existing?.kind === 'deadline' && existing.start !== null ? existing.start : 23 * 60 + 59,
    ),
  )
  const [location, setLocation] = useState(existing?.room ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  // The chosen course's classes on the chosen date, so an exam or deadline can take a
  // class's time in one tap.
  const wantsClassTime =
    (kind === 'exam' || kind === 'deadline') && courseId !== NONE && date !== ''
  const day = useCalendarRange(wantsClassTime ? [classroomId] : [], date, date, 'all')
  const classTimes = wantsClassTime
    ? (day.data ?? []).filter(
        (o) =>
          o.kind === 'class' &&
          o.date === date &&
          o.course?.id === courseId &&
          o.start !== null &&
          !isStruck(o),
      )
    : []

  function applyClassTime(o: Occurrence) {
    const from = actualStart(o)
    setSectionId(o.sectionId ?? NONE)
    if (kind === 'deadline') {
      setDue(toTimeValue(from))
      return
    }
    setAllDay(false)
    setStart(toTimeValue(from))
    setEnd(toTimeValue(o.end ?? from))
    if (o.room) setLocation(o.room)
  }

  const save = useSaveEvent(classroomId)
  const remove = useDeleteEvent()
  // Holidays are whole days; deadlines have one due time instead of a start and an end.
  const isDeadline = kind === 'deadline'
  const wholeDay = kind === 'holiday' || (!isDeadline && allDay)

  const timeError =
    !wholeDay && !isDeadline && start && end && toMinutes(end) < toMinutes(start)
      ? 'Ends before it starts.'
      : null
  const span = wholeDay && date && endDate ? daysBetween(date, endDate) : 0
  const dateError =
    span < 0 ? 'The last day is before the first.' : span > 61 ? 'At most 62 days.' : null
  const valid =
    title.trim() !== '' && date !== '' && (!isDeadline || due !== '') && !timeError && !dateError

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    const tz = schedule.timezone
    const input: EventInput = {
      kind,
      title: title.trim(),
      notes: notes.trim() || null,
      course_id: courseId === NONE ? null : courseId,
      section_id: sectionId === NONE ? null : sectionId,
      all_day: wholeDay,
      // All-day items store local midnight of the first and last day.
      starts_at: zonedToIso(
        date,
        isDeadline ? toMinutes(due) : wholeDay ? 0 : toMinutes(start),
        tz,
      ),
      ends_at: isDeadline
        ? null
        : wholeDay
          ? zonedToIso(endDate, 0, tz)
          : zonedToIso(date, toMinutes(end), tz),
      location: location.trim() || null,
    }
    save.mutate(
      { id: existing?.eventId ?? undefined, input },
      {
        onSuccess: () => {
          toast.success(existing ? 'Saved' : 'Added to the calendar')
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">{existing ? 'Edit' : 'Add to the calendar'}</DialogTitle>
        <DialogDescription>Everyone in the classroom sees it.</DialogDescription>
      </DialogHeader>

      <SegmentedControl label="Kind" options={KINDS} value={kind} onChange={setKind} />

      <div className="space-y-2">
        <Label htmlFor="event-title">Title</Label>
        <Input
          id="event-title"
          placeholder={placeholders[kind]}
          value={title}
          maxLength={120}
          onChange={(e) => {
            setTitle(e.target.value)
          }}
          required
        />
      </div>

      {kind !== 'holiday' && (
        <div className="space-y-2">
          <Label htmlFor="event-course">
            Course <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Select value={courseId} onValueChange={setCourseId}>
            {/* Long course names cut off instead of widening the dialog past a phone screen. */}
            <SelectTrigger
              id="event-course"
              className="w-full min-w-0 *:data-[slot=select-value]:min-w-0"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">
              <SelectItem value={NONE}>No course</SelectItem>
              {schedule.courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span
                    className={cn('size-3 shrink-0 rounded-full', courseColorClasses[c.color].dot)}
                  />
                  <span className="min-w-0 truncate">
                    {c.code} · {c.title}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="event-date">{wholeDay ? 'From' : 'Date'}</Label>
            <Input
              id="event-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                if (endDate < e.target.value) setEndDate(e.target.value)
              }}
              required
            />
          </div>
          {isDeadline && (
            <div className="space-y-2">
              <Label htmlFor="event-due">Due at</Label>
              <Input
                id="event-due"
                type="time"
                value={due}
                onChange={(e) => {
                  setDue(e.target.value)
                }}
                required
              />
            </div>
          )}
          {wholeDay && (
            <div className="space-y-2">
              <Label htmlFor="event-end-date">To</Label>
              <Input
                id="event-end-date"
                type="date"
                value={endDate}
                min={date}
                onChange={(e) => {
                  setEndDate(e.target.value)
                }}
                aria-invalid={dateError !== null}
                required
              />
            </div>
          )}
        </div>
        {dateError && <p className="text-sm text-destructive">{dateError}</p>}
        {classTimes.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {kind === 'deadline' ? 'Due at a class' : 'In a class period'}
            </p>
            <div className="flex flex-wrap gap-2">
              {classTimes.map((o) => {
                const from = actualStart(o)
                const picked =
                  (kind === 'deadline'
                    ? due === toTimeValue(from)
                    : !allDay && start === toTimeValue(from)) && sectionId === (o.sectionId ?? NONE)
                return (
                  <button
                    key={o.key}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => {
                      applyClassTime(o)
                    }}
                    className={cn(
                      'rounded-full border px-3 py-1 text-sm tabular-nums transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      picked && 'border-primary bg-primary/10',
                    )}
                  >
                    {formatTime(from)}
                    {kind !== 'deadline' && o.end !== null && ` – ${formatTime(o.end)}`}
                    {o.sectionName && ` · ${o.sectionName}`}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        {(kind === 'exam' || kind === 'event') && (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={allDay}
              onChange={(e) => {
                setAllDay(e.target.checked)
              }}
            />
            All day
          </label>
        )}
      </div>

      {!wholeDay && !isDeadline && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="event-start">Starts</Label>
            <Input
              id="event-start"
              type="time"
              step={300}
              value={start}
              onChange={(e) => {
                setStart(e.target.value)
              }}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-end">Ends</Label>
            <Input
              id="event-end"
              type="time"
              step={300}
              value={end}
              onChange={(e) => {
                setEnd(e.target.value)
              }}
              aria-invalid={timeError !== null}
              required
            />
          </div>
          {timeError && <p className="col-span-2 -mt-1 text-sm text-destructive">{timeError}</p>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {kind !== 'holiday' && kind !== 'deadline' && (
          <div className="space-y-2">
            <Label htmlFor="event-location">
              Room <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="event-location"
              placeholder="7B02"
              value={location}
              maxLength={120}
              onChange={(e) => {
                setLocation(e.target.value)
              }}
            />
          </div>
        )}
        {schedule.sections.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="event-section">For</Label>
            <Select value={sectionId} onValueChange={setSectionId}>
              <SelectTrigger id="event-section" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Whole batch</SelectItem>
                {sortSections(schedule.sections).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {sectionLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="event-notes">
          {kind === 'exam' ? 'Syllabus' : 'Details'}{' '}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <textarea
          id="event-notes"
          rows={3}
          maxLength={2000}
          value={notes}
          placeholder={kind === 'exam' ? 'Chapters 3–5, linked lists and stacks' : undefined}
          onChange={(e) => {
            setNotes(e.target.value)
          }}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base placeholder:text-faint focus-visible:outline-none md:text-sm"
        />
      </div>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '23503': 'That course or section was just removed. Close this and try again.',
            '23514': 'Check the dates and times: it has to end after it starts.',
            '42501': 'Only moderators and admins can change the calendar.',
          })}
        </p>
      )}

      <DialogFooter className="gap-2 sm:justify-between">
        {existing?.eventId ? (
          <ConfirmDeleteButton
            label="Delete"
            title={`Delete ${existing.title}?`}
            description="It disappears from everyone's calendar."
            pending={remove.isPending}
            onConfirm={() =>
              remove.mutateAsync(existing.eventId ?? '').then(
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
        ) : (
          <span />
        )}
        <Button type="submit" disabled={!valid || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {existing ? 'Save changes' : 'Add'}
        </Button>
      </DialogFooter>
    </form>
  )
}
