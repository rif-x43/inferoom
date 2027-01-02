import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useBreaks } from '@/features/calendar/hooks/useBreaks'
import type { Schedule } from '@/features/routine/api/schedule'
import { BreakDialog, type BreakDraft } from '@/features/routine/components/BreakDialog'
import { semesterOf } from '@/features/routine/model'
import { addDays, daysBetween, formatDateRange, zonedToday } from '@/lib/time'
import { cn } from '@/lib/utils'

/** The days without classes in a semester: PLs, exam weeks and the semester break. */
export function BreaksRow({ classroomId, schedule }: { classroomId: string; schedule: Schedule }) {
  const breaks = useBreaks(classroomId, schedule.timezone)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<BreakDraft | null>(null)
  const today = zonedToday(schedule.timezone).date
  const since = semesterOf(schedule.routine_slots)?.from ?? today
  const shown = (breaks.data ?? []).filter((b) => b.to >= since)
  const last = shown.at(-1)

  const edit = (next: BreakDraft) => {
    setDraft(next)
    setOpen(true)
  }

  return (
    <div className="px-5 py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xs text-muted-foreground">Breaks</h2>
          {breaks.isPending ? (
            <Skeleton className="mt-1 h-5 w-40 rounded-md" aria-label="Loading breaks" />
          ) : breaks.isLoadingError ? (
            <p className="text-sm text-destructive">Couldn't load the breaks.</p>
          ) : (
            shown.length === 0 && (
              <p className="text-sm text-muted-foreground">PL, exams, semester break</p>
            )
          )}
        </div>
        {breaks.isLoadingError ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void breaks.refetch()
            }}
          >
            Try again
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            disabled={breaks.isPending}
            onClick={() => {
              // An exam follows its PL, so the next break starts where the last one ends.
              const from = last && last.to >= today ? addDays(last.to, 1) : today
              edit({ from, taken: shown.map((b) => b.title) })
            }}
          >
            Add
          </Button>
        )}
      </div>

      {shown.length > 0 && (
        <ul className="-mx-2 mt-1">
          {shown.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                onClick={() => {
                  edit({ existing: b })
                }}
                className={cn(
                  'flex min-h-control w-full cursor-pointer items-center justify-between gap-4 rounded-lg px-2 text-left transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  b.to < today && 'opacity-55',
                )}
              >
                <span className="min-w-0 truncate font-semibold">{b.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {formatDateRange(b.from, b.to)} · {daysBetween(b.from, b.to) + 1} days
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <BreakDialog
        classroomId={classroomId}
        schedule={schedule}
        draft={draft}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  )
}
