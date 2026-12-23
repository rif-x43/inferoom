import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { Schedule } from '@/features/routine/api/schedule'
import { CoursesPanel } from '@/features/routine/components/CoursesPanel'
import { SectionsPanel } from '@/features/routine/components/SectionsPanel'
import { SemesterDialog } from '@/features/routine/components/SemesterDialog'
import { useSchedule } from '@/features/routine/hooks/useSchedule'
import { semesterOf } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'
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
      ) : schedule.isError ? (
        <ErrorState
          message={errorMessage(schedule.error)}
          onRetry={() => {
            void schedule.refetch()
          }}
        />
      ) : (
        <>
          <Semester classroomId={classroom.id} schedule={schedule.data} />
          <CoursesPanel classroomId={classroom.id} schedule={schedule.data} />
          <SectionsPanel classroomId={classroom.id} schedule={schedule.data} />
        </>
      )}
    </div>
  )
}

/** One quiet row: the dates and how long that is, with Edit beside them. */
function Semester({ classroomId, schedule }: { classroomId: string; schedule: Schedule }) {
  const [open, setOpen] = useState(false)
  const semester = semesterOf(schedule.routine_slots)

  return (
    <section
      aria-labelledby="semester-heading"
      className="flex items-center justify-between gap-4 rounded-2xl border bg-card px-5 py-4"
    >
      <div className="min-w-0">
        <h2 id="semester-heading" className="text-xs text-muted-foreground">
          Semester
        </h2>
        {semester ? (
          <p className="font-semibold tabular-nums">
            {formatDate(semester.from)} – {formatDate(semester.to)}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {Math.round((daysBetween(semester.from, semester.to) + 1) / 7)} weeks
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Set with the first class you add to the routine.
          </p>
        )}
      </div>
      {semester && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOpen(true)
            }}
          >
            Edit
          </Button>
          <SemesterDialog
            classroomId={classroomId}
            semester={semester}
            open={open}
            onOpenChange={setOpen}
          />
        </>
      )}
    </section>
  )
}
