import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import type { Schedule, ScheduleSection } from '@/features/routine/api/schedule'
import { SectionDialog } from '@/features/routine/components/SectionDialog'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { cn } from '@/lib/utils'

export function SectionsPanel({
  classroomId,
  schedule,
}: {
  classroomId: string
  schedule: Schedule
}) {
  const [dialog, setDialog] = useState<{ open: boolean; section?: ScheduleSection }>({
    open: false,
  })
  const sections = sortSections(schedule.sections)
  const weeklyCount = (sectionId: string) =>
    schedule.routine_slots.filter((s) => s.section_id === sectionId).length

  const addButton = (
    <Button
      className="rounded-full"
      onClick={() => {
        setDialog({ open: true })
      }}
    >
      <Plus />
      Add section
    </Button>
  )

  return (
    <section className="space-y-4">
      {sections.length === 0 ? (
        <EmptyState
          icon={Users}
          title="One batch, no sections"
          message="Every class is for the whole batch. Add sections (A, B) and lab groups (A1, A2) if classes split."
          action={addButton}
          className="rounded-3xl border border-dashed bg-card/40"
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Members pick their own section. Whole-batch classes show for everyone.
            </p>
            {addButton}
          </div>
          <ul className="space-y-2">
            {sections.map((section) => {
              const count = weeklyCount(section.id)
              return (
                <li key={section.id} className={cn(section.parent_id && 'pl-6')}>
                  <button
                    type="button"
                    onClick={() => {
                      setDialog({ open: true, section })
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 text-left transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="font-semibold">{sectionLabel(section)}</span>
                    <span className="text-xs text-muted-foreground">
                      {count === 0 ? 'No own classes' : `${String(count)}× a week`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <SectionDialog
        classroomId={classroomId}
        open={dialog.open}
        onOpenChange={(open) => {
          setDialog((d) => ({ ...d, open }))
        }}
        sections={schedule.sections}
        section={dialog.section}
      />
    </section>
  )
}
