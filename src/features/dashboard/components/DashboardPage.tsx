import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { OccurrenceRow } from '@/features/calendar/components/OccurrenceRow'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import {
  attachExamsToClasses,
  byTime,
  changeLabel,
  changeTone,
  changeToneClass,
  isStruck,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { CompactRow } from '@/features/dashboard/components/CompactRow'
import { NowNext } from '@/features/dashboard/components/NowNext'
import {
  OccurrenceDetailsDialog,
  type OccurrenceDetails,
} from '@/features/dashboard/components/OccurrenceDetailsDialog'
import type { Schedule } from '@/features/routine/api/schedule'
import { SectionPickerDialog } from '@/features/routine/components/SectionPickerDialog'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { useSectionPrompt } from '@/features/routine/hooks/useSectionPrompt'
import { errorMessage } from '@/lib/errors'
import { canModerate, roleLabel } from '@/lib/roles'
import { addDays, daysBetween, formatDayLong, formatDayShort, formatTime } from '@/lib/time'

/** The classroom's first tab: what's happening now, today, and in the next two weeks. */
export function DashboardPage() {
  const classroom = useCurrentClassroom()
  const schedule = useSchedule(classroom.id)
  const mySection = useMySection(classroom.id)

  if (schedule.isPending || mySection.isPending) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
        <PageHeader title={classroom.name} />
        <DashboardSkeleton />
      </div>
    )
  }
  if (schedule.isError || mySection.isError) {
    return (
      <div className="space-y-8">
        <PageHeader title={classroom.name} />
        <ErrorState
          message={errorMessage(schedule.error ?? mySection.error)}
          onRetry={() => {
            void schedule.refetch()
            void mySection.refetch()
          }}
        />
      </div>
    )
  }
  return <Dashboard schedule={schedule.data} mySectionId={mySection.data} />
}

function DashboardSkeleton() {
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

function Dashboard({ schedule, mySectionId }: { schedule: Schedule; mySectionId: string | null }) {
  const classroom = useCurrentClassroom()
  const navigate = useNavigate()
  const [details, setDetails] = useState<OccurrenceDetails | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const now = useZonedNow(schedule.timezone)
  const range = useCalendarRange([classroom.id], now.date, addDays(now.date, 13), 'mine')
  const base = `/c/${classroom.id}`

  const hasSections = schedule.sections.length > 0
  const section = schedule.sections.find((s) => s.id === mySectionId)
  const picker = useSectionPrompt(classroom.id, hasSections, section !== undefined)
  const header = (
    <>
      <PageHeader
        title={classroom.name}
        context={
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <span>{formatDayLong(now.date)}</span>
            <span className="flex items-center gap-2">
              <Badge variant="secondary">{roleLabel[classroom.role]}</Badge>
              {section ? (
                <Badge variant="outline" aria-label={`Section ${section.name}`}>
                  {section.name}
                </Badge>
              ) : (
                hasSections && (
                  <Badge variant="outline" asChild>
                    <button
                      type="button"
                      onClick={() => {
                        picker.onOpenChange(true)
                      }}
                      className="cursor-pointer text-accent"
                    >
                      Pick your section
                    </button>
                  </Badge>
                )
              )}
            </span>
          </div>
        }
      />
      {hasSections && (
        <SectionPickerDialog
          classroomId={classroom.id}
          sections={schedule.sections}
          mySectionId={mySectionId}
          open={picker.open}
          onOpenChange={picker.onOpenChange}
        />
      )}
    </>
  )

  if (range.isPending) {
    return (
      <div className="space-y-8">
        {header}
        <DashboardSkeleton />
      </div>
    )
  }
  if (range.isError) {
    return (
      <div className="space-y-8">
        {header}
        <ErrorState message={errorMessage(range.error)} onRetry={() => void range.refetch()} />
      </div>
    )
  }

  const all = range.data
  if (schedule.routine_slots.length === 0 && all.length === 0) {
    const editable = canModerate(classroom.role)
    return (
      <div className="space-y-8">
        {header}
        <EmptyState
          title={editable ? 'Add the class routine' : 'No routine yet'}
          message={
            editable
              ? 'Add courses and weekly classes once. Everyone then sees today’s classes, room changes and exams here.'
              : 'Your CR hasn’t added the class routine yet. Classes, exams and deadlines will show up here.'
          }
          action={
            editable && (
              <Button asChild>
                <Link to={`${base}/routine`}>Set up the routine</Link>
              </Button>
            )
          }
        />
      </div>
    )
  }

  const { items: today, examFor } = attachExamsToClasses(
    all.filter((o) => o.date === now.date && o.start !== null).sort(byTime),
  )
  const summary = summarizeDay(
    today.filter((o) => o.kind === 'class'),
    now.minutes,
  )
  const holiday = all.find((o) => o.date === now.date && o.kind === 'holiday')
  const byDateTime = (a: Occurrence, b: Occurrence) => a.date.localeCompare(b.date) || byTime(a, b)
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
    .sort(byDateTime)
  const exams = all
    .filter((o) => o.kind === 'exam' && o.change?.kind !== 'cancelled')
    .sort(byDateTime)
  const deadlines = all
    .filter((o) => o.kind === 'deadline' && daysBetween(now.date, o.date) <= 7)
    .sort(byDateTime)
  const upcoming = all
    .filter((o) => o.kind === 'class' && o.date > now.date && !isStruck(o))
    .sort(byDateTime)[0]

  const openDay = (o: Occurrence) => {
    void navigate(`${base}/routine?view=day&date=${o.date}`)
  }
  const openDetails = (occurrence: Occurrence, exam?: Occurrence) => {
    setDetails({ occurrence, exam })
    setDetailsOpen(true)
  }

  return (
    <div className="space-y-8">
      {header}
      <div className="grid gap-10 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-12">
        <div className="min-w-0 space-y-10">
          <NowNext
            current={summary.current}
            next={summary.next}
            nowMinutes={now.minutes}
            fallback={
              holiday
                ? `No classes today: ${holiday.title}.`
                : summary.count > 0
                  ? 'Done for the day.'
                  : 'No classes today.'
            }
            upcoming={upcoming}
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
                    brief
                    onClick={() => {
                      openDetails(o, examFor.get(o.key))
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
                    meta={o.course?.title ?? ''}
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
                      openDetails(o)
                    }}
                    title={<span className="font-semibold">{o.course?.code ?? o.title}</span>}
                    subtitle={o.course && <span className="text-status-exam">{o.title}</span>}
                    meta={[when(o), o.room].filter(Boolean).join(' · ')}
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
                      openDetails(o)
                    }}
                    title={<span className="font-semibold">{o.course?.code ?? o.title}</span>}
                    subtitle={o.course && o.title}
                    meta={when(o)}
                  />
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">Nothing due this week.</p>
            )}
          </section>
        </aside>
      </div>
      <OccurrenceDetailsDialog details={details} open={detailsOpen} onOpenChange={setDetailsOpen} />
    </div>
  )
}

/** 'Wed 24, 11:00 AM', or just the day for all-day items. */
function when(o: Occurrence) {
  return `${formatDayShort(o.date)}${o.start !== null ? `, ${formatTime(o.start)}` : ''}`
}
