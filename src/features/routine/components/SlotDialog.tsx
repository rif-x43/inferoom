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
import type { Schedule, ScheduleSlot } from '@/features/routine/api/schedule'
import { useDeleteSlot, useSaveSlot } from '@/features/routine/hooks/useSchedule'
import {
  courseColorClasses,
  firstClassDate,
  sectionLabel,
  semesterOf,
  sortSections,
} from '@/features/routine/model'
import { dbErrorMessage, errorMessage } from '@/lib/errors'
import {
  addDays,
  daysBetween,
  formatDate,
  orderedWeekdays,
  toMinutes,
  toTimeValue,
  WEEKDAY_LONG,
  zonedToday,
} from '@/lib/time'
import { cn } from '@/lib/utils'

const WHOLE_BATCH = 'batch'
const REPEATS = [
  { value: 'weekly', label: 'Every week' },
  { value: 'alternate', label: 'Every other week' },
] as const
const CYCLE_WEEKS = [
  { value: '0', label: 'Week 1' },
  { value: '1', label: 'Week 2' },
] as const
const MAX_SPAN_DAYS = 400

/** What to open the dialog with: an existing slot, or a tapped empty cell. */
export type SlotDraft = { slot: ScheduleSlot } | { weekday: number; startMinutes: number }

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
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-lg">
        {draft && (
          <SlotForm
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

/** The length most classes already have, so a new one usually needs no end-time edit. */
function usualDuration(slots: ScheduleSlot[]) {
  const counts = new Map<number, number>()
  for (const s of slots) {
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
}: Omit<SlotDialogProps, 'open' | 'onOpenChange' | 'draft'> & {
  draft: SlotDraft
  onDone: () => void
}) {
  const existing = 'slot' in draft ? draft.slot : undefined
  const semester = semesterOf(schedule.routine_slots)
  const defaultStart = existing
    ? toMinutes(existing.start_time)
    : 'startMinutes' in draft
      ? draft.startMinutes
      : 480
  const fallbackFrom = zonedToday(schedule.timezone).date

  const [courseId, setCourseId] = useState(existing?.course_id ?? '')
  const [sectionId, setSectionId] = useState(existing?.section_id ?? WHOLE_BATCH)
  const [weekday, setWeekday] = useState(
    existing?.weekday ?? ('weekday' in draft ? draft.weekday : 0),
  )
  const [start, setStart] = useState(existing?.start_time.slice(0, 5) ?? toTimeValue(defaultStart))
  const [end, setEnd] = useState(
    existing?.end_time.slice(0, 5) ??
      toTimeValue(defaultStart + usualDuration(schedule.routine_slots)),
  )
  const [room, setRoom] = useState(existing?.room ?? '')
  const [teacher, setTeacher] = useState(existing?.teacher ?? '')
  const [from, setFrom] = useState(existing?.effective_from ?? semester?.from ?? fallbackFrom)
  const [to, setTo] = useState(existing?.effective_to ?? semester?.to ?? addDays(fallbackFrom, 120))
  const [repeat, setRepeat] = useState<(typeof REPEATS)[number]['value']>(
    existing?.repeat_weeks === 2 ? 'alternate' : 'weekly',
  )
  const [cycleWeek, setCycleWeek] = useState<(typeof CYCLE_WEEKS)[number]['value']>(
    existing?.week_offset === 1 ? '1' : '0',
  )
  const alternate = repeat === 'alternate'
  const customDates = semester !== null && (from !== semester.from || to !== semester.to)
  const [showDates, setShowDates] = useState(semester === null || customDates)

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
    courseId !== '' &&
    start !== '' &&
    end !== '' &&
    from !== '' &&
    to !== '' &&
    !timeError &&
    !dateError

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: existing?.id,
        input: {
          course_id: courseId,
          section_id: sectionId === WHOLE_BATCH ? null : sectionId,
          weekday,
          start_time: start,
          end_time: end,
          room: room.trim() || null,
          teacher: teacher.trim() || null,
          effective_from: from,
          effective_to: to,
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

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">{existing ? 'Edit class' : 'Add a class'}</DialogTitle>
        <DialogDescription>
          Repeats every {alternate ? 'other week' : 'week'} for the semester.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="slot-course">Course</Label>
        <Select value={courseId} onValueChange={setCourseId}>
          <SelectTrigger id="slot-course" className="w-full">
            <SelectValue placeholder="Pick a course" />
          </SelectTrigger>
          <SelectContent>
            {schedule.courses.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <span className={cn('size-3 rounded-full', courseColorClasses[c.color].dot)} />
                {c.code} · {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="slot-section">For</Label>
          <Select value={sectionId} onValueChange={setSectionId}>
            <SelectTrigger id="slot-section" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={WHOLE_BATCH}>Whole batch</SelectItem>
              {sections.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {sectionLabel(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="slot-day">Day</Label>
          <Select
            value={String(weekday)}
            onValueChange={(value) => {
              setWeekday(Number(value))
            }}
          >
            <SelectTrigger id="slot-day" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {orderedWeekdays(schedule.week_start).map((d) => (
                <SelectItem key={d} value={String(d)}>
                  {WEEKDAY_LONG[d]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="slot-start">Starts</Label>
          <Input
            id="slot-start"
            type="time"
            value={start}
            step={300}
            onChange={(e) => {
              setStart(e.target.value)
            }}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slot-end">Ends</Label>
          <Input
            id="slot-end"
            type="time"
            value={end}
            step={300}
            onChange={(e) => {
              setEnd(e.target.value)
            }}
            aria-invalid={timeError !== null}
            required
          />
        </div>
        {timeError && <p className="col-span-2 -mt-1 text-sm text-destructive">{timeError}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="slot-room">
            Room <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="slot-room"
            placeholder="7A01"
            value={room}
            maxLength={40}
            onChange={(e) => {
              setRoom(e.target.value)
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slot-teacher">
            Teacher <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="slot-teacher"
            placeholder={course?.teacher ?? 'Course teacher'}
            value={teacher}
            maxLength={80}
            onChange={(e) => {
              setTeacher(e.target.value)
            }}
          />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Repeats</legend>
        <div className="flex flex-wrap gap-2">
          <SegmentedControl label="Repeats" options={REPEATS} value={repeat} onChange={setRepeat} />
          {alternate && (
            <SegmentedControl
              label="Runs in"
              options={CYCLE_WEEKS}
              value={cycleWeek}
              onChange={setCycleWeek}
            />
          )}
        </div>
        {alternate && from && (
          <p className="text-sm text-muted-foreground">
            First class {WEEKDAY_LONG[weekday]},{' '}
            {formatDate(firstClassDate(from, weekday, schedule.week_start, 2, Number(cycleWeek)))},
            then every other week. For lab groups that take turns, give the other group Week{' '}
            {cycleWeek === '0' ? '2' : '1'}.
          </p>
        )}
      </fieldset>

      {showDates ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">
            {semester ? 'Runs between' : 'Semester dates'}
          </legend>
          {!semester && (
            <p className="text-xs text-muted-foreground">
              Set these once. Every new class uses them.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              aria-label="First day"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
              }}
              required
            />
            <Input
              type="date"
              aria-label="Last day"
              value={to}
              onChange={(e) => {
                setTo(e.target.value)
              }}
              aria-invalid={dateError !== null}
              required
            />
          </div>
          {dateError && <p className="text-sm text-destructive">{dateError}</p>}
        </fieldset>
      ) : (
        <p className="text-sm text-muted-foreground">
          Runs all semester, {formatDate(from)} to {formatDate(to)}.{' '}
          <button
            type="button"
            className="font-semibold text-accent underline-offset-4 hover:underline"
            onClick={() => {
              setShowDates(true)
            }}
          >
            Change dates
          </button>
        </p>
      )}

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '23503': 'That course or section was just removed. Close this and try again.',
            '23514': 'Check the times and dates: a class has to end after it starts.',
          })}
        </p>
      )}

      <DialogFooter className="gap-2 sm:justify-between">
        {existing ? (
          <ConfirmDeleteButton
            label="Delete class"
            title="Delete this class?"
            description="It leaves the routine for every week, along with its room changes and cancellations."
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
        ) : (
          <span />
        )}
        <Button type="submit" className="rounded-full" disabled={!valid || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {existing ? 'Save changes' : 'Add class'}
        </Button>
      </DialogFooter>
    </form>
  )
}
