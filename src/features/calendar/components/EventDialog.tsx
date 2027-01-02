import { BookOpen, Calendar, Clock, PencilLine, Users } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
import { DatePicker } from '@/components/DatePicker'
import { bareInput, bareSelect, FieldRow, RowSelectContent } from '@/components/FieldRow'
import { ScrollFade } from '@/components/ScrollFade'
import { TimePicker } from '@/components/TimePicker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { EventInput } from '@/features/calendar/api/calendar'
import { KINDS, type Kind, type NewEvent } from '@/features/calendar/eventKinds'
import { useDeleteEvent, useSaveEvent } from '@/features/calendar/hooks/useCalendarMutations'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import { actualStart, isStruck, type Occurrence } from '@/features/calendar/model'
import type { Schedule } from '@/features/routine/api/schedule'
import { courseColorClasses, sectionLabel, sortSections } from '@/features/routine/model'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import { daysBetween, formatTime, toMinutes, toTimeValue, zonedToIso } from '@/lib/time'
import { cn } from '@/lib/utils'

const NONE = 'none'

/** A new event, or an existing one from the calendar. */
export type EventDraft = NewEvent | { occurrence: Occurrence }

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
      <DialogContent className="sm:max-w-md">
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

export function EventForm({
  classroomId,
  schedule,
  draft,
  onDone,
  onPickClass,
}: Omit<EventDialogProps, 'open' | 'onOpenChange' | 'draft'> & {
  draft: EventDraft
  onDone: () => void
  /** On the routine the kind can also be a class, which has its own form. */
  onPickClass?: () => void
}) {
  const existing = 'occurrence' in draft ? draft.occurrence : undefined
  const fresh = 'occurrence' in draft ? undefined : draft
  const startDate = existing?.date ?? fresh?.date ?? ''

  const [kind, setKind] = useState<Kind>(
    existing && existing.kind !== 'class' ? existing.kind : (fresh?.kind ?? 'exam'),
  )
  const [title, setTitle] = useState(existing?.title ?? '')
  const [courseId, setCourseId] = useState(existing?.course?.id ?? (fresh?.courseId || NONE))
  const [sectionId, setSectionId] = useState(existing?.sectionId ?? fresh?.sectionId ?? NONE)
  const [date, setDate] = useState(startDate)
  const [endDate, setEndDate] = useState(existing?.endDate ?? startDate)
  // New exams and events have times; one saved as all-day before keeps its dates.
  const allDay = existing ? existing.start === null && existing.kind !== 'holiday' : false
  const [start, setStart] = useState(fresh?.start ?? toTimeValue(existing?.start ?? 8 * 60))
  const [end, setEnd] = useState(fresh?.end ?? toTimeValue(existing?.end ?? 8 * 60 + 50))
  // Deadlines fall due at a time on their day; an older all-day one starts at 11:59 PM.
  const [due, setDue] = useState(
    toTimeValue(
      existing?.kind === 'deadline' && existing.start !== null ? existing.start : 23 * 60 + 59,
    ),
  )
  const [location, setLocation] = useState(existing?.room ?? fresh?.room ?? '')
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
    setStart(toTimeValue(from))
    setEnd(toTimeValue(o.end ?? from))
    if (o.room) setLocation(o.room)
  }

  const save = useSaveEvent(classroomId)
  const remove = useDeleteEvent()
  // Holidays are whole days; deadlines have one due time instead of a start and an end.
  const isDeadline = kind === 'deadline'
  const wholeDay = kind === 'holiday' || (!isDeadline && allDay)
  const hasRoom = kind === 'exam' || kind === 'event'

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
      course_id: kind === 'holiday' || courseId === NONE ? null : courseId,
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
    <form onSubmit={submit} className="flex max-h-[calc(90dvh-3rem)] flex-col gap-4">
      <DialogHeader className="gap-1 text-left">
        <DialogTitle className="sr-only">{existing ? 'Edit' : 'Add to the calendar'}</DialogTitle>
        <DialogDescription className="sr-only">
          Everyone in the classroom sees it.
        </DialogDescription>
        {/* As in the details popup: what kind it is, then its name and room in large. */}
        <Select
          value={kind}
          onValueChange={(next) => {
            if (next === 'class') onPickClass?.()
            else setKind(next as Kind)
          }}
        >
          <SelectTrigger
            aria-label="Kind"
            className={cn(
              bareSelect,
              'flex-none self-start text-muted-foreground data-[size=default]:h-8',
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            {onPickClass && <SelectItem value="class">Class</SelectItem>}
            {KINDS.map((k) => (
              <SelectItem key={k.value} value={k.value}>
                {k.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-4">
          <input
            aria-label="Title"
            placeholder="Title"
            value={title}
            maxLength={120}
            onChange={(e) => {
              setTitle(e.target.value)
            }}
            required
            className={cn(bareInput, 'flex-1 text-xl font-semibold tracking-tight [--line-y:1rem]')}
          />
          {hasRoom && (
            <input
              aria-label="Room"
              placeholder="Room"
              value={location}
              maxLength={120}
              onChange={(e) => {
                setLocation(e.target.value)
              }}
              className={cn(
                bareInput,
                'w-24 text-right font-semibold tracking-tight [--line-y:1rem]',
                location.length > 6 ? 'text-base' : 'text-2xl',
              )}
            />
          )}
        </div>
      </DialogHeader>

      <ScrollFade>
        {!wholeDay && (
          <FieldRow icon={Clock} className="font-semibold">
            {isDeadline ? (
              <TimePicker bare aria-label="Due at" value={due} onChange={setDue} />
            ) : (
              <>
                <TimePicker bare aria-label="Starts" value={start} onChange={setStart} />
                <span aria-hidden="true">–</span>
                <TimePicker
                  bare
                  aria-label="Ends"
                  value={end}
                  onChange={setEnd}
                  aria-invalid={timeError !== null}
                />
              </>
            )}
          </FieldRow>
        )}
        {timeError && <p className="pb-2 pl-7 text-sm text-destructive">{timeError}</p>}
        {classTimes.length > 0 && (
          <div
            role="group"
            aria-label={isDeadline ? 'Due at a class' : 'In a class period'}
            className="flex flex-wrap gap-2 pb-2 pl-7"
          >
            {classTimes.map((o) => {
              const from = actualStart(o)
              const picked =
                (kind === 'deadline' ? due === toTimeValue(from) : start === toTimeValue(from)) &&
                sectionId === (o.sectionId ?? NONE)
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
        )}

        <FieldRow icon={Calendar}>
          <DatePicker
            bare
            aria-label={wholeDay ? 'First day' : 'Date'}
            value={date}
            weekStart={schedule.week_start}
            onChange={(next) => {
              setDate(next)
              if (endDate < next) setEndDate(next)
            }}
          />
          {wholeDay && (
            <span className="flex items-center gap-2">
              <span aria-hidden="true">–</span>
              <DatePicker
                bare
                aria-label="Last day"
                value={endDate}
                min={date}
                weekStart={schedule.week_start}
                onChange={setEndDate}
                aria-invalid={dateError !== null}
              />
            </span>
          )}
        </FieldRow>
        {dateError && <p className="pb-2 pl-7 text-sm text-destructive">{dateError}</p>}

        {kind !== 'holiday' && (
          <FieldRow icon={BookOpen}>
            <Select value={courseId} onValueChange={setCourseId}>
              {/* Long course names cut off instead of widening the popup. */}
              <SelectTrigger
                aria-label="Course"
                className={cn(bareSelect, 'min-w-0 *:data-[slot=select-value]:min-w-0')}
              >
                <SelectValue />
              </SelectTrigger>
              <RowSelectContent>
                <SelectItem value={NONE}>No course</SelectItem>
                {schedule.courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span
                      className={cn(
                        'size-3 shrink-0 rounded-full',
                        courseColorClasses[c.color].dot,
                      )}
                    />
                    <span className="min-w-0 truncate">
                      {c.code} · {c.title}
                    </span>
                  </SelectItem>
                ))}
              </RowSelectContent>
            </Select>
          </FieldRow>
        )}

        {schedule.sections.length > 0 && (
          <FieldRow icon={Users}>
            <Select value={sectionId} onValueChange={setSectionId}>
              <SelectTrigger aria-label="For" className={bareSelect}>
                <SelectValue />
              </SelectTrigger>
              <RowSelectContent>
                <SelectItem value={NONE}>Whole batch</SelectItem>
                {sortSections(schedule.sections).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {sectionLabel(s)}
                  </SelectItem>
                ))}
              </RowSelectContent>
            </Select>
          </FieldRow>
        )}

        <FieldRow icon={PencilLine}>
          {/* Grows with the text, where the browser can. */}
          <textarea
            aria-label={kind === 'exam' ? 'Syllabus' : 'Details'}
            placeholder={kind === 'exam' ? 'Syllabus' : 'Details'}
            rows={1}
            maxLength={2000}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value)
            }}
            className="field-sizing-content max-h-40 w-full resize-none border-b border-input bg-transparent py-2 outline-none placeholder:text-faint focus:border-accent focus-visible:outline-none"
          />
        </FieldRow>
      </ScrollFade>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '23503': 'That course or section was just removed. Close this and try again.',
            '23514': 'Check the dates and times: it has to end after it starts.',
            '42501': 'Only moderators and admins can change the calendar.',
          })}
        </p>
      )}

      <DialogFooter className="flex-row items-center justify-end sm:justify-end">
        {existing?.eventId && (
          <div className="mr-auto -ml-2">
            <ConfirmDeleteButton
              iconOnly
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
          </div>
        )}
        <Button type="submit" disabled={!valid} loading={save.isPending}>
          {existing ? 'Save' : 'Add'}
        </Button>
      </DialogFooter>
    </form>
  )
}
