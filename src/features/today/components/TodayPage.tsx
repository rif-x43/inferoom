import { ChevronRight, Plus, Ticket } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { ClassroomAvatar } from '@/components/ClassroomAvatar'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { OccurrenceRow } from '@/features/calendar/components/OccurrenceRow'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import {
  actualStart,
  attachExamsToClasses,
  byTime,
  changeLabel,
  changeTone,
  changeToneClass,
  isStruck,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { JoinByCodeDialog } from '@/features/invites/components/JoinByCodeDialog'
import { errorMessage } from '@/lib/errors'
import { roleLabel } from '@/lib/roles'
import {
  addDays,
  daysBetween,
  formatClock,
  formatDayLong,
  formatDayShort,
  formatDuration,
} from '@/lib/time'
import { cn } from '@/lib/utils'

/** AUST classrooms share one zone; the device's zone is the best guess across classrooms. */
const DEVICE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone

export function TodayPage() {
  const classrooms = useMyClassrooms()
  const now = useZonedNow(DEVICE_TZ)

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-page py-6 md:py-8">
      <PageHeader title="Today" context={formatDayLong(now.date)} />
      {classrooms.isPending ? (
        <TodaySkeleton />
      ) : classrooms.isError ? (
        <ErrorState
          message={errorMessage(classrooms.error)}
          onRetry={() => void classrooms.refetch()}
        />
      ) : classrooms.data.length === 0 ? (
        <EmptyState
          title="Join your first classroom"
          message="Use the code or link your CR shared. If you're the CR, create one and invite your batch."
          action={<ClassroomActions />}
        />
      ) : (
        <TodayContent classrooms={classrooms.data} now={now} />
      )}
    </div>
  )
}

function TodaySkeleton() {
  return (
    <div className="grid gap-8 wide:grid-cols-[minmax(0,1fr)_20rem]" aria-busy="true">
      <div className="space-y-4">
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
      <Skeleton className="h-72 rounded-lg" />
    </div>
  )
}

function ClassroomActions() {
  return (
    <>
      <JoinByCodeDialog
        trigger={
          <Button variant="outline">
            <Ticket />
            Join with code
          </Button>
        }
      />
      <CreateClassroomDialog
        trigger={
          <Button>
            <Plus />
            Create
          </Button>
        }
      />
    </>
  )
}

function TodayContent({
  classrooms,
  now,
}: {
  classrooms: MyClassroom[]
  now: { date: string; minutes: number }
}) {
  const navigate = useNavigate()
  const ids = classrooms.map((c) => c.id)
  const range = useCalendarRange(ids, now.date, addDays(now.date, 13), 'mine')
  const names = new Map(classrooms.map((c) => [c.id, c.name]))
  const many = classrooms.length > 1
  const where = (o: Occurrence) => (many ? names.get(o.classroomId) : undefined)

  const all = range.data ?? []
  const { items: today, examFor } = attachExamsToClasses(
    all.filter((o) => o.date === now.date && o.start !== null).sort(byTime),
  )
  const summary = summarizeDay(
    today.filter((o) => o.kind === 'class'),
    now.minutes,
  )
  const holiday = all.find((o) => o.date === now.date && o.kind === 'holiday')
  const laterChanges = all
    .filter(
      (o) =>
        o.kind === 'class' &&
        o.date > now.date &&
        daysBetween(now.date, o.date) <= 6 &&
        o.change !== null &&
        o.change.kind !== 'tentative' &&
        !(o.change.kind === 'cancelled' && o.change.holiday !== null),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))
  const exams = all
    .filter((o) => o.kind === 'exam' && o.change?.kind !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))
  const deadlines = all
    .filter((o) => o.kind === 'deadline' && daysBetween(now.date, o.date) <= 7)
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))
  const nextDay = all
    .filter((o) => o.kind === 'class' && o.date > now.date && !isStruck(o))
    .sort((a, b) => a.date.localeCompare(b.date) || byTime(a, b))[0]

  const openDay = (o: Occurrence) => {
    void navigate(`/c/${o.classroomId}/routine?view=day&date=${o.date}`)
  }
  const openCalendar = (o: Occurrence) => {
    void navigate(`/c/${o.classroomId}?date=${o.date}&month=${o.date.slice(0, 7)}`)
  }

  if (range.isPending) return <TodaySkeleton />
  if (range.isError) {
    return <ErrorState message={errorMessage(range.error)} onRetry={() => void range.refetch()} />
  }

  return (
    <div className="grid gap-10 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-12">
      <div className="min-w-0 space-y-10">
        <NowNext
          current={summary.current}
          next={summary.next}
          nowMinutes={now.minutes}
          where={where}
          fallback={
            holiday
              ? `No classes today: ${holiday.title}.`
              : summary.count > 0
                ? 'Done for the day.'
                : 'No classes today.'
          }
          tomorrow={nextDay}
          today={now.date}
        />

        <section>
          <SectionHeader
            title="Today's classes"
            count={summary.count > 0 ? summary.count : undefined}
          />
          {today.length > 0 ? (
            <ul className="mt-1 divide-y border-y">
              {today.map((o) => (
                <OccurrenceRow
                  key={o.key}
                  occurrence={o}
                  exam={examFor.get(o.key)}
                  nowMinutes={now.minutes}
                  context={where(o)}
                  onClick={() => {
                    openDay(o)
                  }}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {holiday ? `${holiday.title}. Enjoy the day off.` : 'Nothing on the routine today.'}
            </p>
          )}
        </section>

        {laterChanges.length > 0 && (
          <section>
            <SectionHeader title="Changes this week" count={laterChanges.length} />
            <ul className="mt-1 divide-y border-y">
              {laterChanges.map((o) => (
                <CompactRow
                  key={o.key}
                  date={o.date}
                  today={now.date}
                  onClick={() => {
                    openDay(o)
                  }}
                  title={
                    <>
                      <span className="font-semibold">{o.course?.code ?? o.title}</span>{' '}
                      {o.change && (
                        <span className={changeToneClass[changeTone(o.change)]}>
                          {changeLabel(o.change)}
                        </span>
                      )}
                    </>
                  }
                  meta={[o.course?.title, where(o)].filter(Boolean).join(' · ')}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="space-y-10">
        <section>
          <SectionHeader
            title="Exams"
            count={exams.length > 0 ? exams.length : undefined}
            action={<span className="text-xs text-faint">Next 14 days</span>}
          />
          {exams.length > 0 ? (
            <ul className="mt-1 divide-y border-y">
              {exams.map((o) => (
                <CompactRow
                  key={o.key}
                  date={o.date}
                  today={now.date}
                  onClick={() => {
                    openCalendar(o)
                  }}
                  title={
                    <>
                      <span className="font-semibold text-status-exam">{o.title}</span>
                      {o.course && <span> · {o.course.code}</span>}
                    </>
                  }
                  meta={[
                    `${formatDayShort(o.date)}${o.start !== null ? `, ${formatClock(o.start)}` : ''}`,
                    o.room,
                    where(o),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">No exams in the next two weeks.</p>
          )}
        </section>

        <section>
          <SectionHeader
            title="Deadlines"
            count={deadlines.length > 0 ? deadlines.length : undefined}
            action={<span className="text-xs text-faint">Next 7 days</span>}
          />
          {deadlines.length > 0 ? (
            <ul className="mt-1 divide-y border-y">
              {deadlines.map((o) => (
                <CompactRow
                  key={o.key}
                  date={o.date}
                  today={now.date}
                  onClick={() => {
                    openCalendar(o)
                  }}
                  title={<span className="font-semibold">{o.title}</span>}
                  meta={[o.course?.code, where(o)].filter(Boolean).join(' · ')}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">Nothing due this week.</p>
          )}
        </section>

        <section>
          <SectionHeader title="Classrooms" count={classrooms.length} />
          <ul className="mt-1 divide-y border-y">
            {classrooms.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/c/${c.id}`}
                  className="-mx-2 flex min-h-row items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-hover active:bg-pressed"
                >
                  <ClassroomAvatar id={c.id} name={c.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-pretty">{c.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {roleLabel[c.role]} · {c.member_count}{' '}
                      {c.member_count === 1 ? 'member' : 'members'}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-faint" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <ClassroomActions />
          </div>
        </section>
      </aside>
    </div>
  )
}

function countdown(today: string, date: string) {
  const days = daysBetween(today, date)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${String(days)} days`
}

function CompactRow({
  title,
  meta,
  date,
  today,
  onClick,
}: {
  title: ReactNode
  meta: string
  date: string
  today: string
  onClick: () => void
}) {
  const days = daysBetween(today, date)
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="-mx-2 flex min-h-row w-[calc(100%+1rem)] cursor-pointer items-start gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-hover active:bg-pressed"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-pretty">{title}</span>
          {meta && <span className="block text-xs text-muted-foreground">{meta}</span>}
        </span>
        <span
          className={cn(
            'shrink-0 text-xs tabular-nums',
            days <= 1 ? 'font-semibold text-foreground' : 'text-muted-foreground',
          )}
        >
          {countdown(today, date)}
        </span>
      </button>
    </li>
  )
}

function NowNext({
  current,
  next,
  nowMinutes,
  where,
  fallback,
  tomorrow,
  today,
}: {
  current: Occurrence | null
  next: Occurrence | null
  nowMinutes: number
  where: (o: Occurrence) => string | undefined
  fallback: string
  tomorrow: Occurrence | undefined
  today: string
}) {
  const o = current ?? next
  if (!o) {
    return (
      <section className="rounded-lg border bg-card p-5">
        <p className="text-xl font-semibold">{fallback}</p>
        {tomorrow && (
          <p className="mt-1 text-sm text-muted-foreground">
            Next: {tomorrow.course?.code ?? tomorrow.title}{' '}
            {daysBetween(today, tomorrow.date) === 1
              ? 'tomorrow'
              : `on ${formatDayShort(tomorrow.date)}`}{' '}
            at {formatClock(actualStart(tomorrow))}
            {tomorrow.room && `, room ${tomorrow.room}`}.
          </p>
        )}
      </section>
    )
  }

  const start = actualStart(o)
  const end = o.end ?? start
  const progress = current ? Math.min(1, (nowMinutes - start) / Math.max(1, end - start)) : 0
  const context = where(o)

  return (
    <section
      className="rounded-lg border bg-card p-5"
      aria-label={current ? 'Current class' : 'Next class'}
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent">
            {current
              ? `Now · ${formatDuration(end - nowMinutes)} left`
              : `Next · in ${formatDuration(start - nowMinutes)}`}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-pretty">{o.title}</p>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {[o.course?.code, `${formatClock(start)}–${formatClock(end)}`, o.teacher, context]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {o.change && (
            <p className={cn('mt-1 text-sm font-semibold', changeToneClass[changeTone(o.change)])}>
              {changeLabel(o.change)}
            </p>
          )}
        </div>
        {o.room && (
          <div className="shrink-0 text-right">
            <p className="text-xs text-faint">Room</p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{o.room}</p>
          </div>
        )}
      </div>
      {current && (
        <div
          className="mt-5 h-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Class progress"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${String(progress * 100)}%` }}
          />
        </div>
      )}
      {current && next && (
        <p className="mt-3 text-sm text-muted-foreground">
          Then {next.course?.code ?? next.title} at {formatClock(actualStart(next))}
          {next.room && ` in ${next.room}`}
        </p>
      )}
    </section>
  )
}
