import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ClassChangeDialog } from '@/features/calendar/components/ClassChangeDialog'
import { EventDialog, type EventDraft } from '@/features/calendar/components/EventDialog'
import { actualStart, isStruck, type Occurrence } from '@/features/calendar/model'
import {
  OccurrenceDetailsDialog,
  type OccurrenceDetails,
} from '@/features/dashboard/components/OccurrenceDetailsDialog'
import type { Schedule } from '@/features/routine/api/schedule'
import { SlotDialog, type SlotDraft } from '@/features/routine/components/SlotDialog'
import { withExamTeacher } from '@/features/routine/model'
import { toTimeValue } from '@/lib/time'

/** A CT, quiz or online held in a class: its course, group, room and time. */
const examIn = (o: Occurrence): EventDraft => ({
  date: o.date,
  courseId: o.course?.id,
  sectionId: o.sectionId,
  room: o.room ?? undefined,
  start: toTimeValue(actualStart(o)),
  end: toTimeValue(o.end ?? actualStart(o)),
})

type Opened<T> = { open: boolean; value: T | null }
const closed = { open: false, value: null }

/**
 * Tapping a class, exam or deadline opens its details. Editors also get its actions there:
 * post a change to a class, edit the class on the routine, or edit an exam or deadline.
 * `show` opens the details; `editSlot` opens the routine editor directly (adding a class);
 * `dialogs` goes once into the page.
 */
export function useOccurrenceDetails({
  classroomId,
  schedule,
  editable,
}: {
  classroomId: string
  schedule: Schedule
  editable: boolean
}) {
  const [details, setDetails] = useState<Opened<OccurrenceDetails>>(closed)
  const [slot, setSlot] = useState<Opened<SlotDraft>>(closed)
  const [change, setChange] = useState<Opened<Occurrence>>(closed)
  const [event, setEvent] = useState<Opened<EventDraft>>(closed)

  const show = (occurrence: Occurrence, exam?: Occurrence, due?: Occurrence[]) => {
    setDetails({
      open: true,
      value: { occurrence: withExamTeacher(occurrence, schedule), exam, due },
    })
  }
  const editSlot = (draft: SlotDraft) => {
    setSlot({ open: true, value: draft })
  }
  // Swap the details for the editor, so only one dialog is ever up.
  const then = (next: () => void) => () => {
    setDetails((d) => ({ ...d, open: false }))
    next()
  }

  const o = details.value?.occurrence
  const exam = details.value?.exam
  const routineSlot = o?.slotId ? schedule.routine_slots.find((s) => s.id === o.slotId) : undefined
  const actions =
    !editable || !o ? null : o.kind === 'class' ? (
      <>
        {!exam && !isStruck(o) && (
          <Button
            variant="ghost"
            onClick={then(() => {
              setEvent({ open: true, value: examIn(o) })
            })}
          >
            Add exam
          </Button>
        )}
        {exam && (
          <Button
            variant="ghost"
            onClick={then(() => {
              setEvent({ open: true, value: { occurrence: exam } })
            })}
          >
            Edit {exam.title}
          </Button>
        )}
        {o.slotId && (
          <Button
            variant="outline"
            onClick={then(() => {
              setChange({ open: true, value: o })
            })}
          >
            Post a change
          </Button>
        )}
        {routineSlot && (
          <Button
            onClick={then(() => {
              editSlot({ slot: routineSlot })
            })}
          >
            Edit class
          </Button>
        )}
      </>
    ) : (
      <Button
        onClick={then(() => {
          setEvent({ open: true, value: { occurrence: o } })
        })}
      >
        Edit
      </Button>
    )

  const dialogs = (
    <>
      <OccurrenceDetailsDialog
        details={details.value}
        open={details.open}
        onOpenChange={(open) => {
          setDetails((d) => ({ ...d, open }))
        }}
        actions={actions}
      />
      {editable && (
        <>
          <SlotDialog
            classroomId={classroomId}
            schedule={schedule}
            draft={slot.value}
            open={slot.open}
            onOpenChange={(open) => {
              setSlot((d) => ({ ...d, open }))
            }}
          />
          <ClassChangeDialog
            classroomId={classroomId}
            occurrence={change.value}
            weekStart={schedule.week_start}
            open={change.open}
            onOpenChange={(open) => {
              setChange((d) => ({ ...d, open }))
            }}
          />
          <EventDialog
            classroomId={classroomId}
            schedule={schedule}
            draft={event.value}
            open={event.open}
            onOpenChange={(open) => {
              setEvent((d) => ({ ...d, open }))
            }}
          />
        </>
      )}
    </>
  )

  return { show, editSlot, dialogs }
}
