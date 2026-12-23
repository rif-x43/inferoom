import { Check, Coffee, MapPin, Plus, User } from 'lucide-react'
import type { ScheduleCourse, ScheduleSection, ScheduleSlot } from '@/features/routine/api/schedule'
import { courseColorClasses, packSpans, summarizeDay } from '@/features/routine/model'
import { formatDuration, formatMinutes, formatTimeRange, toMinutes, WEEKDAY_LONG } from '@/lib/time'
import { cn } from '@/lib/utils'

type RoutineDayBentoProps = {
  weekday: number
  /** Already filtered to the viewer's sections. */
  slots: ScheduleSlot[]
  courses: Map<string, ScheduleCourse>
  sections: Map<string, ScheduleSection>
  /** Minutes since midnight in the classroom's time zone, when this day is today. */
  nowMinutes: number | null
  onAdd?: (weekday: number, startMinutes: number) => void
  onEdit?: (slot: ScheduleSlot) => void
}

/**
 * One day as a bento grid: a hero tile for what's on now or next, a tile with the
 * shape of the day, then a tile per class (on desktop, labs and other long classes go
 * wide).
 */
export function RoutineDayBento({
  weekday,
  slots,
  courses,
  sections,
  nowMinutes,
  onAdd,
  onEdit,
}: RoutineDayBentoProps) {
  const day = summarizeDay(slots.filter((s) => s.weekday === weekday))
  const isToday = nowMinutes !== null
  const state = (slot: ScheduleSlot) => {
    if (nowMinutes === null) return 'later'
    if (toMinutes(slot.end_time) <= nowMinutes) return 'done'
    if (toMinutes(slot.start_time) <= nowMinutes) return 'now'
    return 'later'
  }
  const tileCount = day.sorted.length + (onAdd ? 1 : 0)
  const phoneSpans = packSpans(Array<number>(tileCount).fill(1), 2)
  const desktopSpans = packSpans(
    [
      ...day.sorted.map((s) => (toMinutes(s.end_time) - toMinutes(s.start_time) >= 120 ? 2 : 1)),
      ...(onAdd ? [1] : []),
    ],
    4,
  )
  const spanClass = (i: number) =>
    cn(PHONE_SPAN[phoneSpans[i] ?? 1], DESKTOP_SPAN[desktopSpans[i] ?? 1])

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <HeroTile weekday={weekday} sorted={day.sorted} courses={courses} nowMinutes={nowMinutes} />

      {day.first !== null && (
        <div className="col-span-2 grid grid-cols-3 divide-x divide-border rounded-2xl border bg-card py-4 md:col-span-4">
          <Stat label="Classes" value={String(day.sorted.length)} />
          <Stat
            label="On campus"
            value={formatDuration(day.last - day.first)}
            detail={`${formatMinutes(day.first)} – ${formatMinutes(day.last)}`}
          />
          <Stat
            label="Longest break"
            value={
              day.longestGap ? formatDuration(day.longestGap.to - day.longestGap.from) : 'None'
            }
            detail={day.longestGap ? `from ${formatMinutes(day.longestGap.from)}` : 'back to back'}
          />
        </div>
      )}

      {day.sorted.map((slot, i) => {
        const course = courses.get(slot.course_id)
        const section = slot.section_id ? sections.get(slot.section_id) : undefined
        const when = state(slot)
        const teacher = slot.teacher ?? course?.teacher
        const tile = (
          <>
            <span className="flex items-start justify-between gap-2">
              <span className="text-xl leading-tight font-semibold tracking-tight">
                {course?.code ?? 'Class'}
              </span>
              {when === 'now' && (
                <span className="rounded-full bg-foreground px-2 py-1 text-xs font-semibold tracking-wide text-background uppercase">
                  Now
                </span>
              )}
              {when === 'done' && (
                <Check className="size-4 shrink-0 opacity-70" aria-label="Done" />
              )}
            </span>
            <span className="line-clamp-2 text-sm opacity-90">{course?.title}</span>
            <span className="mt-auto space-y-1 pt-3 text-xs opacity-85">
              <span className="block font-semibold tabular-nums">
                {formatTimeRange(slot.start_time, slot.end_time)}
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {slot.room && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" />
                    {slot.room}
                  </span>
                )}
                {teacher && (
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <User className="size-3 shrink-0" />
                    <span className="truncate">{teacher}</span>
                  </span>
                )}
                {section && (
                  <span className="rounded-full bg-background/50 px-2 font-semibold">
                    {section.name}
                  </span>
                )}
              </span>
            </span>
          </>
        )
        const className = cn(
          'flex min-h-36 flex-col rounded-2xl border p-4 text-left transition-[opacity,filter]',
          course ? courseColorClasses[course.color].block : 'bg-muted',
          spanClass(i),
          when === 'done' && 'opacity-50',
          when === 'now' && 'ring-2 ring-foreground/70',
        )
        return onEdit ? (
          <button
            key={slot.id}
            type="button"
            className={cn(
              className,
              'hover:brightness-125 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            )}
            onClick={() => {
              onEdit(slot)
            }}
          >
            {tile}
          </button>
        ) : (
          <div key={slot.id} className={className}>
            {tile}
          </div>
        )
      })}

      {onAdd && (
        <button
          type="button"
          onClick={() => {
            onAdd(weekday, day.last ?? 8 * 60)
          }}
          className={cn(
            'flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-sm font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            spanClass(day.sorted.length),
          )}
        >
          <Plus className="size-5" />
          Add a class
        </button>
      )}

      {!isToday && day.sorted.length === 0 && !onAdd && (
        <p className="col-span-2 py-6 text-center text-sm text-muted-foreground md:col-span-4">
          No classes on {WEEKDAY_LONG[weekday]}.
        </p>
      )}
    </div>
  )
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="min-w-0 px-3 text-center">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{value}</p>
      {detail && <p className="text-xs text-balance text-muted-foreground">{detail}</p>}
    </div>
  )
}

const PHONE_SPAN: Record<number, string> = { 1: 'col-span-1', 2: 'col-span-2' }
const DESKTOP_SPAN: Record<number, string> = {
  1: 'md:col-span-1',
  2: 'md:col-span-2',
  3: 'md:col-span-3',
  4: 'md:col-span-4',
}

/** Today: what's on now or next. Other days: a one-line overview. */
function HeroTile({
  weekday,
  sorted,
  courses,
  nowMinutes,
}: {
  weekday: number
  sorted: ScheduleSlot[]
  courses: Map<string, ScheduleCourse>
  nowMinutes: number | null
}) {
  const shell = 'col-span-2 rounded-2xl p-5 md:col-span-4 md:p-6'

  if (nowMinutes === null) {
    return (
      <div className={cn(shell, 'border bg-card')}>
        <p className="text-sm font-semibold text-muted-foreground">{WEEKDAY_LONG[weekday]}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight">
          {sorted.length === 0
            ? 'No classes'
            : `${String(sorted.length)} ${sorted.length === 1 ? 'class' : 'classes'}`}
        </p>
      </div>
    )
  }

  const current = sorted.find(
    (s) => toMinutes(s.start_time) <= nowMinutes && nowMinutes < toMinutes(s.end_time),
  )
  const next = sorted.find((s) => toMinutes(s.start_time) > nowMinutes)
  const focus = current ?? next
  const course = focus ? courses.get(focus.course_id) : undefined

  if (!focus) {
    return (
      <div className={cn(shell, 'flex items-center gap-4 border bg-card')}>
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-accent">
          <Coffee className="size-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Today</p>
          <p className="text-xl font-semibold tracking-tight">
            {sorted.length === 0 ? 'No classes today' : "That's a wrap for today"}
          </p>
        </div>
      </div>
    )
  }

  const start = toMinutes(focus.start_time)
  const end = toMinutes(focus.end_time)
  const progress = current ? Math.round(((nowMinutes - start) / (end - start)) * 100) : 0
  const eyebrow = current
    ? `Now · ends in ${formatDuration(end - nowMinutes)}`
    : start - nowMinutes <= 180
      ? `Next up · in ${formatDuration(start - nowMinutes)}`
      : `Next up · at ${formatMinutes(start)}`

  return (
    <div className={cn(shell, 'relative overflow-hidden bg-primary text-primary-foreground')}>
      <p className="text-sm font-semibold text-primary-foreground/80">{eyebrow}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight md:text-3xl">
        {course?.code ?? 'Class'}
      </p>
      <p className="mt-1 line-clamp-1 text-primary-foreground/90">{course?.title}</p>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-primary-foreground/85">
        <span className="tabular-nums">{formatTimeRange(focus.start_time, focus.end_time)}</span>
        {focus.room && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-4" />
            {focus.room}
          </span>
        )}
        {(focus.teacher ?? course?.teacher) && (
          <span className="inline-flex items-center gap-1">
            <User className="size-4" />
            {focus.teacher ?? course?.teacher}
          </span>
        )}
      </p>
      {current && (
        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Class progress"
        >
          <div className="h-full rounded-full bg-white" style={{ width: `${String(progress)}%` }} />
        </div>
      )}
    </div>
  )
}
