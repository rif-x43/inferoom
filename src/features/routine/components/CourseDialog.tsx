import { Check, Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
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
import type { ScheduleCourse } from '@/features/routine/api/schedule'
import { useDeleteCourse, useSaveCourse } from '@/features/routine/hooks/useSchedule'
import {
  courseColorClasses,
  courseSlot,
  pickableCourseColors,
  type CourseColor,
} from '@/features/routine/model'
import { dbErrorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

type CourseDialogProps = {
  classroomId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Editing this course; undefined adds a new one. */
  course?: ScheduleCourse
  /** For a new course: the first colour no other course uses yet. */
  suggestedColor: CourseColor
}

export function CourseDialog({ open, onOpenChange, ...props }: CourseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        {/* Remounts per course so the form starts from its values. */}
        <CourseForm
          key={props.course?.id ?? 'new'}
          {...props}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function CourseForm({
  classroomId,
  course,
  suggestedColor,
  onDone,
}: Omit<CourseDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const [code, setCode] = useState(course?.code ?? '')
  const [title, setTitle] = useState(course?.title ?? '')
  const [teacher, setTeacher] = useState(course?.teacher ?? '')
  const [color, setColor] = useState<CourseColor>(course?.color ?? suggestedColor)
  const save = useSaveCourse(classroomId)
  const remove = useDeleteCourse(classroomId)

  const valid = code.trim().length > 0 && title.trim().length > 0

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: course?.id,
        input: {
          code: code.trim().toUpperCase(),
          title: title.trim(),
          teacher: teacher.trim() || null,
          color,
        },
      },
      {
        onSuccess: () => {
          toast.success(course ? 'Course updated' : 'Course added')
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">{course ? 'Edit course' : 'Add a course'}</DialogTitle>
        <DialogDescription>
          The code and colour show on every class in the routine.
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-[7.5rem_1fr] gap-3">
        <div className="space-y-2">
          <Label htmlFor="course-code">Code</Label>
          <Input
            id="course-code"
            placeholder="CSE2201"
            value={code}
            maxLength={20}
            onChange={(e) => {
              setCode(e.target.value)
            }}
            autoFocus={!course}
            autoCapitalize="characters"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="course-title">Short title</Label>
          <Input
            id="course-title"
            placeholder="Database"
            value={title}
            maxLength={80}
            onChange={(e) => {
              setTitle(e.target.value)
            }}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="course-teacher">
          Teacher <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="course-teacher"
          placeholder="Usual teacher, e.g. Dr. Rahman"
          value={teacher}
          maxLength={80}
          onChange={(e) => {
            setTeacher(e.target.value)
          }}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Colour</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {pickableCourseColors.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={courseSlot[color] === courseSlot[c]}
              aria-label={courseSlot[c]}
              onClick={() => {
                setColor(c)
              }}
              className={cn(
                'grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-background transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-ring',
                courseColorClasses[c].dot,
                courseSlot[color] === courseSlot[c] && 'ring-2 ring-foreground',
              )}
            >
              {courseSlot[color] === courseSlot[c] && <Check className="size-4 text-background" />}
            </button>
          ))}
        </div>
      </fieldset>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, { '23505': 'A course with this code already exists.' })}
        </p>
      )}

      <DialogFooter className="gap-2 sm:justify-between">
        {course ? (
          <ConfirmDeleteButton
            label="Delete course"
            title={`Delete ${course.code}?`}
            description="Events linked to it keep their details but lose the course tag."
            pending={remove.isPending}
            onConfirm={() =>
              remove.mutateAsync(course.id).then(
                () => {
                  toast.success('Course deleted')
                  onDone()
                },
                (error: unknown) => {
                  toast.error(
                    dbErrorMessage(error, {
                      '23503': 'This course still has classes in the routine. Remove them first.',
                    }),
                  )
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
          {course ? 'Save changes' : 'Add course'}
        </Button>
      </DialogFooter>
    </form>
  )
}
