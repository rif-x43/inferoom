import { Plus } from 'lucide-react'
import { useState } from 'react'
import { SectionHeader } from '@/components/SectionHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { Button } from '@/components/ui/button'
import type { Schedule, ScheduleSection } from '@/features/routine/api/schedule'
import { SectionDialog } from '@/features/routine/components/SectionDialog'

const byName = (a: ScheduleSection, b: ScheduleSection) =>
  a.name.localeCompare(b.name, undefined, { numeric: true })

/** One row per section, its lab groups as chips under it. Tap either to edit it. */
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
  const sections = schedule.sections
  const parents = sections.filter((s) => !s.parent_id).sort(byName)
  const groupsOf = (id: string) => sections.filter((s) => s.parent_id === id).sort(byName)
  const weekly = (sectionId: string) => {
    const count = schedule.routine_slots.filter((s) => s.section_id === sectionId).length
    return count === 0 ? 'No classes of its own' : `${String(count)}× a week`
  }
  const edit = (section?: ScheduleSection) => {
    setDialog({ open: true, section })
  }

  return (
    <section>
      {parents.length === 0 ? (
        <EmptyState
          title="One batch, no sections"
          message="Every class is for the whole batch. Add sections (A, B) and lab groups (A1, A2) if classes split."
          action={
            <Button
              onClick={() => {
                edit()
              }}
            >
              <Plus />
              Add section
            </Button>
          }
        />
      ) : (
        <>
          <SectionHeader
            title="Sections"
            count={parents.length}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  edit()
                }}
              >
                <Plus />
                Add section
              </Button>
            }
          />
          <p className="text-sm text-muted-foreground">
            Members pick their own. Whole-batch classes show for everyone.
          </p>
          <ul className="mt-3 divide-y border-y">
            {parents.map((section) => {
              const groups = groupsOf(section.id)
              return (
                <li key={section.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => {
                      edit(section)
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 text-left"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted font-semibold">
                      {section.name}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Section {section.name}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {weekly(section.id)}
                      </span>
                    </span>
                  </button>
                  {groups.length > 0 && (
                    <ul
                      className="mt-3 flex flex-wrap gap-2 pl-12"
                      aria-label={`Lab groups of ${section.name}`}
                    >
                      {groups.map((group) => (
                        <li key={group.id}>
                          <button
                            type="button"
                            onClick={() => {
                              edit(group)
                            }}
                            className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors hover:bg-hover"
                            aria-label={`Lab group ${group.name}, ${weekly(group.id)}`}
                          >
                            <span className="font-semibold">{group.name}</span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {weekly(group.id)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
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
