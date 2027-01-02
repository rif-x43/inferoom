import {
  Calendar,
  CalendarRange,
  Clock,
  Repeat as RepeatIcon,
  Tag,
  User,
  Users,
} from 'lucide-react'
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
import { EventForm } from '@/features/calendar/components/EventDialog'
import { KINDS, type Kind, type NewEvent } from '@/features/calendar/eventKinds'
import type { Schedule, ScheduleSlot } from '@/features/routine/api/schedule'
import { useDeleteSlot, useSaveSlot } from '@/features/routine/hooks/useSchedule'
import {
  courseColorClasses,
  firstClassDate,
  isSingleClass,
  repeatingSlots,
  sectionLabel,
  semesterOf,
  sortSections,
} from '@/features/routine/model'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import {
  addDays,
  daysBetween,
  formatDayShort,
  orderedWeekdays,
  toMinutes,
  toTimeValue,
  WEEKDAY_LONG,
  weekdayOf,
  zonedToday,
} from '@/lib/time'
import { cn } from '@/lib/utils'

const WHOLE_BATCH = 'batch'
/** A class that isn't one of the courses, like a bootcamp: it has a title of its own. */
const NO_COURSE = 'none'
const USUAL_LABEL = 'Extra class'
const REPEATS = [
  { value: 'none', label: 'None' },
  { value: 'weekly', label: 'Every week' },
  { value: 'alternate', label: 'Every other week' },
] as const
type Repeat = (typeof REPEATS)[number]['value']
const MAX_SPAN_DAYS = 400

/** What to open the dialog with: an existing slot, or a tapped empty cell. */
export type SlotDraft = { slot: ScheduleSlot } | { date: string; startMinutes: number }

type SlotDialogProps = {
  classroomId: string
  schedule: Schedule
  draft: SlotDraft | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SlotDialog({ draft, open, onOpenChange, ...props }: SlotDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {draft && (
          <AddOrEdit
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

type FormProps = Omit<SlotDialogProps, 'open' | 'onOpenChange' | 'draft'> & {
  draft: SlotDraft
  onDone: () => void
}

/** A class; while adding, its kind can be switched to an exam, a deadline or an event. */
function AddOrEdit(props: FormProps) {
  const [event, setEvent] = useState<NewEvent | null>(null)
  if (!event) return <SlotForm {...props} onPickEvent={setEvent} />
  return (
    <EventForm
      {...props}
      draft={event}
      onPickClass={() => {
        setEvent(null)
      }}
    />
  )
}

/** The length most classes already have, so a new one usually needs no end-time edit. */
function usualDuration(slots: ScheduleSlot[]) {
  const counts = new Map<number, number>()
  for (const s of repeatingSlots(slots)) {
    const length = toMinutes(s.end_time) - toMinutes(s.start_time)
    counts.set(length, (counts.get(length) ?? 0) + 1)
  }
  let best = 60
  let bestCount = 0
  for (const [length, count] of counts) {
    if (count > bestCount) {
      best = length
      bestCount = count
    }
  }
  return best
}

function SlotForm({
  classroomId,
  schedule,
  draft,
  onDone,
  onPickEvent,
}: FormProps & { onPickEvent: (event: NewEvent) => void }) {
  const existing = 'slot' in draft ? draft.slot : undefined
  const semester = semesterOf(schedule.routine_slots)
  const defaultStart = existing
    ? toMinutes(existing.start_time)
    : 'startMinutes' in draft
      ? draft.startMinutes
      : 480
  const today = zonedToday(schedule.timezone).date

  const [courseId, setCourseId] = useState(existing ? (existing.course_id ?? NO_COURSE) : '')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [label, setLabel] = useState(existing?.label ?? '')
  const ownTitle = courseId === NO_COURSE
  const [sectionId, setSectionId] = useState(existing?.section_id ?? WHOLE_BATCH)
  const [weekday, setWeekday] = useState(
    existing?.weekday ?? weekdayOf('date' in draft ? draft.date : today),
  )
  // The date of a class that doesn't repeat.
  const [day, setDay] = useState(existing?.effective_from ?? ('date' in draft ? draft.date : today))
  const [start, setStart] = useState(existing?.start_time.slice(0, 5) ?? toTimeValue(defaultStart))
  const [end, setEnd] = useState(
    existing?.end_time.slice(0, 5) ??
      toTimeValue(defaultStart + usualDuration(schedule.routine_slots)),
  )
  const [room, setRoom] = useState(existing?.room ?? '')
  const [teacher, setTeacher] = useState(existing?.teacher ?? '')
  const single = existing !== undefined && isSingleClass(existing)
  const own = single ? undefined : existing
  const [from, setFrom] = useState(own?.effective_from ?? semester?.from ?? today)
  const [to, setTo] = useState(own?.effective_to ?? semester?.to ?? addDays(today, 120))
  const [repeat, setRepeat] = useState<Repeat>(
    single ? 'none' : existing?.repeat_weeks === 2 ? 'alternate' : 'weekly',
  )
  const [cycleWeek, setCycleWeek] = useState(existing?.week_offset === 1 ? '1' : '0')
  const repeats = repeat !== 'none'
  const alternate = repeat === 'alternate'
  // Classes run all semester. Only the first one, or one with other dates, shows them.
  const [ownDates] = useState(semester === null || from !== semester.from || to !== semester.to)

  const save = useSaveSlot(classroomId)
  const remove = useDeleteSlot(classroomId)
  const course = schedule.courses.find((c) => c.id === courseId)
  const sections = sortSections(schedule.sections)

  const timeError =
    start && end && toMinutes(end) <= toMinutes(start) ? 'Ends before it starts.' : null
  const span = from && to ? daysBetween(from, to) : 0
  const dateError =
    span < 0
      ? 'The last day is before the first.'
      : span > MAX_SPAN_DAYS
        ? 'That is longer than a semester (over 400 days).'
        : null
  const valid =
    (ownTitle ? title.trim() !== '' : courseId !== '') &&
    start !== '' &&
    end !== '' &&
    !timeError &&
    (repeat === 'none' ? day !== '' : from !== '' && to !== '' && !dateError)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: existing?.id,
        input: {
          course_id: ownTitle ? null : courseId,
          title: ownTitle ? title.trim() : null,
          label: label.trim() || null,
          section_id: sectionId === WHOLE_BATCH ? null : sectionId,
          weekday: repeats ? weekday : weekdayOf(day),
          start_time: start,
          end_time: end,
          room: room.trim() || null,
          teacher: teacher.trim() || null,
          effective_from: repeats ? from : day,
          effective_to: repeats ? to : day,
          repeat_weeks: alternate ? 2 : 1,
          week_offset: alternate ? Number(cycleWeek) : 0,
        },
      },
      {
        onSuccess: () => {
          toast.success(existing ? 'Class updated' : 'Class added')
          onDone()
        },
      },
    )
  }

  const pickRepeat = (next: string) => {
    setRepeat(next as Repeat)
    if (next === 'none') setDay(firstClassDate(today, weekday, schedule.week_start, 1, 0))
    else if (!repeats) setWeekday(weekdayOf(day))
  }

  return (
    <form onSubmit={submit} className="flex max-h-[calc(90dvh-3rem)] flex-col gap-4">
      <DialogHeader className="gap-1 text-left">
        {'date' in draft ? (
          <>
            <DialogDescription className="sr-only">
              Everyone in the classroom sees it.
            </DialogDescription>
            <Select
              value="class"
              onValueChange={(next) => {
                onPickEvent({
                  kind: next as Kind,
                  date: repeats ? draft.date : day,
                  start,
                  end,
                  courseId: ownTitle ? undefined : courseId,
                  sectionId: sectionId === WHOLE_BATCH ? null : sectionId,
                  room,
                })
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
                <SelectItem value="class">Class</SelectItem>
                {KINDS.map((k) => (
                  <SelectItem key={k.value} value={k.value}>
                    {k.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        ) : (
          <DialogDescription className="pr-8 text-xs text-foreground">
            {course?.code ?? 'Class'}
          </DialogDescription>
        )}
        <DialogTitle className="sr-only">{existing ? 'Edit class' : 'Add a class'}</DialogTitle>
        {/* As in the details popup: the course, and the room in large across from it. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4">
          <div className="flex min-w-0 items-center gap-1">
            {ownTitle && (
              <input
                aria-label="Title"
                placeholder="Title"
                value={title}
                maxLength={120}
                onChange={(e) => {
                  setTitle(e.target.value)
                }}
                required
                className={cn(
                  bareInput,
                  'flex-1 font-semibold tracking-tight [--line-y:1rem]',
                  title.length > 10 ? 'text-base' : 'text-xl',
                )}
              />
            )}
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger
                aria-label="Course"
                className={cn(
                  bareSelect,
                  'h-auto min-h-control justify-start text-left text-xl leading-6 font-semibold tracking-tight whitespace-normal data-placeholder:text-faint *:data-[slot=select-value]:line-clamp-2',
                  // Typing the title instead: just the arrow, to go back to a course.
                  ownTitle && 'flex-none *:data-[slot=select-value]:sr-only',
                )}
              >
                <SelectValue placeholder="Course">{course?.title ?? 'No course'}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_COURSE}>No course</SelectItem>
                {schedule.courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className={cn('size-3 rounded-full', courseColorClasses[c.color].dot)} />
                    {c.code} · {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <input
            aria-label="Room"
            placeholder="Room"
            value={room}
            maxLength={40}
            onChange={(e) => {
              setRoom(e.target.value)
            }}
            className={cn(
              bareInput,
              'w-24 text-right font-semibold tracking-tight [--line-y:1rem]',
              room.length > 6 ? 'text-base' : 'text-2xl',
            )}
          />
        </div>
      </DialogHeader>

      <ScrollFade>
        <FieldRow icon={Clock} className="font-semibold">
          <TimePicker bare aria-label="Starts" value={start} onChange={setStart} />
          <span aria-hidden="true">–</span>
          <TimePicker
            bare
            aria-label="Ends"
            value={end}
            onChange={setEnd}
            aria-invalid={timeError !== null}
          />
        </FieldRow>
        {timeError && <p className="pb-2 pl-7 text-sm text-destructive">{timeError}</p>}

        <FieldRow icon={RepeatIcon}>
          <Select value={repeat} onValueChange={pickRepeat}>
            <SelectTrigger aria-label="Repeats" className={bareSelect}>
              <SelectValue />
            </SelectTrigger>
            <RowSelectContent>
              {REPEATS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </RowSelectContent>
          </Select>
        </FieldRow>

        <FieldRow icon={Calendar}>
          {repeats ? (
            <Select
              value={String(weekday)}
              onValueChange={(value) => {
                setWeekday(Number(value))
              }}
            >
              <SelectTrigger aria-label="Day" className={bareSelect}>
                <SelectValue />
              </SelectTrigger>
              <RowSelectContent>
                {orderedWeekdays(schedule.week_start).map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {WEEKDAY_LONG[d]}
                  </SelectItem>
                ))}
              </RowSelectContent>
            </Select>
          ) : (
            <DatePicker
              bare
              aria-label="Date"
              value={day}
              weekStart={schedule.week_start}
              onChange={setDay}
            />
          )}
          {/* Which of the two weeks, by the date of its first class. */}
          {alternate && from && (
            <Select value={cycleWeek} onValueChange={setCycleWeek}>
              <SelectTrigger aria-label="First class" className={cn(bareSelect, 'basis-full')}>
                <SelectValue />
              </SelectTrigger>
              <RowSelectContent>
                {['0', '1'].map((week) => (
                  <SelectItem key={week} value={week}>
                    from{' '}
                    {formatDayShort(
                      firstClassDate(from, weekday, schedule.week_start, 2, Number(week)),
                    )}
                  </SelectItem>
                ))}
              </RowSelectContent>
            </Select>
          )}
        </FieldRow>

        {repeats && ownDates && (
          <FieldRow icon={CalendarRange}>
            <DatePicker
              bare
              aria-label="First day"
              value={from}
              weekStart={schedule.week_start}
              onChange={setFrom}
            />
            <span aria-hidden="true">–</span>
            <DatePicker
              bare
              aria-label="Last day"
              value={to}
              min={from}
              weekStart={schedule.week_start}
              onChange={setTo}
              aria-invalid={dateError !== null}
            />
          </FieldRow>
        )}
        {repeats && dateError && <p className="pb-2 pl-7 text-sm text-destructive">{dateError}</p>}

        {sections.length > 0 && (
          <FieldRow icon={Users}>
            <Select value={sectionId} onValueChange={setSectionId}>
              <SelectTrigger aria-label="For" className={bareSelect}>
                <SelectValue />
              </SelectTrigger>
              <RowSelectContent>
                <SelectItem value={WHOLE_BATCH}>Whole batch</SelectItem>
                {sections.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {sectionLabel(s)}
                  </SelectItem>
                ))}
              </RowSelectContent>
            </Select>
          </FieldRow>
        )}

        <FieldRow icon={User}>
          <input
            aria-label="Teacher"
            placeholder={course?.teacher ?? 'Teacher'}
            value={teacher}
            maxLength={80}
            onChange={(e) => {
              setTeacher(e.target.value)
            }}
            className={bareInput}
          />
        </FieldRow>

        <FieldRow icon={Tag}>
          <input
            aria-label="Label"
            placeholder="Label"
            value={label}
            maxLength={30}
            onChange={(e) => {
              setLabel(e.target.value)
            }}
            className={cn(bareInput, 'w-auto flex-1')}
          />
          {label === '' && (
            <button
              type="button"
              onClick={() => {
                setLabel(USUAL_LABEL)
              }}
              className="rounded-full border px-3 py-1 transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {USUAL_LABEL}
            </button>
          )}
        </FieldRow>
      </ScrollFade>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '23503': 'That course or section was just removed. Close this and try again.',
            '23514': 'Check the times and dates: a class has to end after it starts.',
          })}
        </p>
      )}

      <DialogFooter className="flex-row items-center justify-end sm:justify-end">
        {existing && (
          <div className="mr-auto -ml-2">
            <ConfirmDeleteButton
              iconOnly
              label="Delete class"
              title="Delete this class?"
              description={
                isSingleClass(existing)
                  ? 'It leaves the routine.'
                  : 'It leaves the routine for every week, along with its changes.'
              }
              pending={remove.isPending}
              onConfirm={() =>
                remove.mutateAsync(existing.id).then(
                  () => {
                    toast.success('Class deleted')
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
