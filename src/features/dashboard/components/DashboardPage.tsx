import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import type { Occurrence } from '@/features/calendar/model'
import { DashboardOverview } from '@/features/dashboard/components/DashboardOverview'
import {
  OccurrenceDetailsDialog,
  type OccurrenceDetails,
} from '@/features/dashboard/components/OccurrenceDetailsDialog'
import { useDashboardRange } from '@/features/dashboard/hooks/useDashboardRange'
import { nextExam, planDashboard } from '@/features/dashboard/sections'
import type { Schedule } from '@/features/routine/api/schedule'
import { SectionPickerDialog } from '@/features/routine/components/SectionPickerDialog'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { useSectionPrompt } from '@/features/routine/hooks/useSectionPrompt'
import { withExamTeacher } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'
import { addDays, formatDayLong } from '@/lib/time'

/** The classroom's first tab: what's on now, what can't wait, and the next few days. */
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
  if (schedule.isLoadingError || mySection.isLoadingError) {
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
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
      <Skeleton className="h-64 rounded-lg" />
    </div>
  )
}

function Dashboard({ schedule, mySectionId }: { schedule: Schedule; mySectionId: string | null }) {
  const classroom = useCurrentClassroom()
  const [details, setDetails] = useState<OccurrenceDetails | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const now = useZonedNow(schedule.timezone)
  const range = useDashboardRange(classroom.id, now.date)
  const all = range.data ?? []
  const plan = planDashboard(all, now)
  const nearExam = nextExam(all, now.date)
  // Nothing in the next few days: look further, so the next exam is always in sight.
  const lookFurther = range.data !== undefined && plan.upcoming.length === 0 && !nearExam
  const later = useCalendarRange(
    lookFurther ? [classroom.id] : [],
    addDays(now.date, 14),
    addDays(now.date, 60),
    'mine',
    { partial: true },
  )

  const hasSections = schedule.sections.length > 0
  const section = schedule.sections.find((s) => s.id === mySectionId)
  const picker = useSectionPrompt(classroom.id, hasSections, section !== undefined)
  const header = (
    <>
      <PageHeader
        title={classroom.name}
        context={formatDayLong(now.date)}
        // The section lives in the classroom menu; without one, your own classes are missing.
        actions={
          hasSections &&
          !section && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                picker.onOpenChange(true)
              }}
            >
              Select your section
            </Button>
          )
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
  if (range.isLoadingError) {
    return (
      <div className="space-y-8">
        {header}
        <ErrorState message={errorMessage(range.error)} onRetry={() => void range.refetch()} />
      </div>
    )
  }

  if (schedule.routine_slots.length === 0 && all.length === 0) {
    const editable = canModerate(classroom.role)
    return (
      <div className="space-y-8">
        {header}
        <EmptyState
          title={editable ? 'Add the class routine' : 'No routine yet'}
          message={
            editable
              ? 'Add courses and weekly classes once. Everyone sees them here.'
              : 'Classes show up here once your CR adds them.'
          }
          action={
            editable && (
              <Button asChild>
                <Link to={`/c/${classroom.id}/routine`}>Set up the routine</Link>
              </Button>
            )
          }
        />
      </div>
    )
  }

  const openDetails = (occurrence: Occurrence, exam?: Occurrence) => {
    setDetails({ occurrence: withExamTeacher(occurrence, schedule), exam })
    setDetailsOpen(true)
  }

  return (
    <div className="space-y-8">
      {header}
      <DashboardOverview
        plan={plan}
        farExam={nearExam ?? (lookFurther ? nextExam(later.data ?? [], now.date) : undefined)}
        holiday={all.find((o) => o.date === now.date && o.kind === 'holiday')?.title}
        now={now}
        onOpen={openDetails}
      />
      <OccurrenceDetailsDialog details={details} open={detailsOpen} onOpenChange={setDetailsOpen} />
    </div>
  )
}
