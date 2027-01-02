import { useState, type ReactNode } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { Schedule } from '@/features/routine/api/schedule'
import { BreaksRow } from '@/features/routine/components/BreaksRow'
import { CoursesPanel } from '@/features/routine/components/CoursesPanel'
import { SectionsPanel } from '@/features/routine/components/SectionsPanel'
import { PeriodDialog } from '@/features/routine/components/PeriodDialog'
import { SemesterDialog } from '@/features/routine/components/SemesterDialog'
import { useSchedule } from '@/features/routine/hooks/useSchedule'
import { semesterOf } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate, isAdmin } from '@/lib/roles'
import { daysBetween, formatDate } from '@/lib/time'

const TITLE = 'Courses & Sections'

/** The routine's building blocks: semester dates, courses, sections. Admins and moderators. */
export function CoursesSectionsPage() {
  const classroom = useCurrentClassroom()
  const schedule = useSchedule(classroom.id)

  if (!canModerate(classroom.role)) {
    return (
      <div className="space-y-6">
        <PageHeader title={TITLE} />
        <EmptyState
          title="Kept by your CR"
          message="Admins and moderators set up the courses, sections and semester dates. You'll see them in the routine."
        />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader title={TITLE} context={classroom.name} />
      {schedule.isPending ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading courses and sections">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      ) : schedule.isLoadingError ? (
        <ErrorState
          message={errorMessage(schedule.error)}
          onRetry={() => {
            void schedule.refetch()
          }}
        />
      ) : (
        <>
          <Setup
            classroomId={classroom.id}
            schedule={schedule.data}
            isAdmin={isAdmin(classroom.role)}
          />
          <CoursesPanel classroomId={classroom.id} schedule={schedule.data} />
          <SectionsPanel classroomId={classroom.id} schedule={schedule.data} />
        </>
      )}
    </div>
  )
}

/** The routine's settings, one quiet row each, Edit beside them. */
function Setup({
  classroomId,
  schedule,
  isAdmin,
}: {
  classroomId: string
  schedule: Schedule
  isAdmin: boolean
}) {
  const [dialog, setDialog] = useState<'semester' | 'period' | null>(null)
  const semester = semesterOf(schedule.routine_slots)
  const close = (open: boolean) => {
    if (!open) setDialog(null)
  }

  return (
    <section aria-label="Routine setup" className="divide-y rounded-2xl border bg-card">
      <SetupRow
        label="Semester"
        onEdit={
          semester
            ? () => {
                setDialog('semester')
              }
            : undefined
        }
      >
        {semester ? (
          <>
            {formatDate(semester.from)} – {formatDate(semester.to)}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {Math.round((daysBetween(semester.from, semester.to) + 1) / 7)} weeks
            </span>
          </>
        ) : (
          <span className="text-sm font-normal text-muted-foreground">
            Set with the first class you add to the routine.
          </span>
        )}
      </SetupRow>
      <BreaksRow classroomId={classroomId} schedule={schedule} />
      <SetupRow
        label="Class period"
        onEdit={
          isAdmin
            ? () => {
                setDialog('period')
              }
            : undefined
        }
      >
        {schedule.routine_period} min
        <span className="ml-2 text-sm font-normal text-muted-foreground">
          a line in the week view at each one
        </span>
      </SetupRow>

      {semester && (
        <SemesterDialog
          classroomId={classroomId}
          semester={semester}
          weekStart={schedule.week_start}
          open={dialog === 'semester'}
          onOpenChange={close}
        />
      )}
      <PeriodDialog
        classroomId={classroomId}
        period={schedule.routine_period}
        open={dialog === 'period'}
        onOpenChange={close}
      />
    </section>
  )
}

function SetupRow({
  label,
  onEdit,
  children,
}: {
  label: string
  /** Absent when this person can't change it. */
  onEdit: (() => void) | undefined
  children: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-xs text-muted-foreground">{label}</h2>
        <p className="font-semibold tabular-nums">{children}</p>
      </div>
      {onEdit && (
        <Button variant="outline" size="sm" onClick={onEdit}>
          Edit
        </Button>
      )}
    </div>
  )
}
