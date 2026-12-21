import { BookOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import type { Schedule, ScheduleCourse } from '@/features/routine/api/schedule'
import { CourseDialog } from '@/features/routine/components/CourseDialog'
import { courseColorClasses, courseColors } from '@/features/routine/model'
import { cn } from '@/lib/utils'

export function CoursesPanel({
  classroomId,
  schedule,
}: {
  classroomId: string
  schedule: Schedule
}) {
  // Keeps the course while the dialog animates closed.
  const [dialog, setDialog] = useState<{ open: boolean; course?: ScheduleCourse }>({ open: false })
  const courses = [...schedule.courses].sort((a, b) =>
    a.code.localeCompare(b.code, undefined, { numeric: true }),
  )
  const used = new Set(courses.map((c) => c.color))
  const suggestedColor = courseColors.find((c) => !used.has(c)) ?? 'indigo'
  const weeklyCount = (courseId: string) =>
    schedule.routine_slots.filter((s) => s.course_id === courseId).length

  const addButton = (
    <Button
      className="rounded-full"
      onClick={() => {
        setDialog({ open: true })
      }}
    >
      <Plus />
      Add course
    </Button>
  )

  return (
    <section className="space-y-4">
      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          message="Add each course once with its code and colour. Then place its classes on the routine."
          action={addButton}
          className="rounded-3xl border border-dashed bg-card/40"
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              {courses.length} {courses.length === 1 ? 'course' : 'courses'}
            </p>
            {addButton}
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {courses.map((course) => {
              const count = weeklyCount(course.id)
              return (
                <li key={course.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setDialog({ open: true, course })
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        'size-3 shrink-0 rounded-full',
                        courseColorClasses[course.color].dot,
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{course.code}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {course.title}
                        {course.teacher && ` · ${course.teacher}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {count === 0 ? 'Not in routine' : `${String(count)}× a week`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <CourseDialog
        classroomId={classroomId}
        open={dialog.open}
        onOpenChange={(open) => {
          setDialog((d) => ({ ...d, open }))
        }}
        course={dialog.course}
        suggestedColor={suggestedColor}
      />
    </section>
  )
}
