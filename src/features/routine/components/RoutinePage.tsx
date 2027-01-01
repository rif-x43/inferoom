import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { Schedule } from '@/features/routine/api/schedule'
import { GroupPicker } from '@/features/routine/components/GroupPicker'
import { RoutineView } from '@/features/routine/components/RoutineView'
import { SectionPickerDialog } from '@/features/routine/components/SectionPickerDialog'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { useSectionPrompt } from '@/features/routine/hooks/useSectionPrompt'
import { routineTones, visibleSections } from '@/features/routine/model'
import {
  isRoutineView,
  savedRoutineView,
  savedSections,
  saveRoutineView,
  saveSections,
} from '@/features/routine/preferences'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'

export function RoutinePage() {
  const classroom = useCurrentClassroom()
  const schedule = useSchedule(classroom.id)
  const mySection = useMySection(classroom.id)

  return (
    <div className="space-y-6">
      {schedule.isPending || mySection.isPending ? (
        <>
          <PageHeader title="Routine" />
          <div className="space-y-3" aria-busy="true" aria-label="Loading routine">
            <Skeleton className="h-9 w-56 rounded-full" />
            <Skeleton className="h-[28rem] rounded-2xl" />
          </div>
        </>
      ) : schedule.isLoadingError || mySection.isLoadingError ? (
        <>
          <PageHeader title="Routine" />
          <ErrorState
            message={errorMessage(schedule.error ?? mySection.error)}
            onRetry={() => {
              void schedule.refetch()
              void mySection.refetch()
            }}
          />
        </>
      ) : (
        <RoutineScreen schedule={schedule.data} mySectionId={mySection.data} />
      )}
    </div>
  )
}

function RoutineScreen({
  schedule,
  mySectionId,
}: {
  schedule: Schedule
  mySectionId: string | null
}) {
  const classroom = useCurrentClassroom()
  const editable = canModerate(classroom.role)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const viewParam = searchParams.get('view')
  // The view last used; before that, members get the day and editors the whole week.
  const view = isRoutineView(viewParam)
    ? viewParam
    : (savedRoutineView() ?? (editable ? 'week' : 'day'))
  const hasSections = schedule.sections.length > 0
  const mySection = schedule.sections.find((s) => s.id === mySectionId)
  const mine = mySection?.id ?? null
  // The groups last picked here, else the member's own (whole-batch classes only without one).
  const [pick, setPick] = useState<{ mine: string | null; picked: string[] } | null>(null)
  const saved = (pick?.mine === mine ? pick.picked : savedSections(classroom.id, mine))?.filter(
    (id) => schedule.sections.some((s) => s.id === id),
  )
  const shown = saved?.length ? saved : mine ? [mine] : []
  const picker = useSectionPrompt(classroom.id, hasSections, mySection !== undefined)

  const setParam = (key: 'view' | 'date', value: string | null) => {
    setSearchParams(
      (params) => {
        if (value === null) params.delete(key)
        else params.set(key, value)
        return params
      },
      { replace: true },
    )
  }
  const dateParam = searchParams.get('date')
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null

  return (
    <>
      <RoutineView
        classroomId={classroom.id}
        schedule={schedule}
        visibleSections={hasSections ? visibleSections(schedule.sections, shown) : null}
        toneOf={routineTones(schedule.sections, shown)}
        fullCodes={shown.length <= 1}
        groupPicker={
          hasSections && (
            <GroupPicker
              sections={schedule.sections}
              picked={shown}
              mine={mine}
              onChange={(picked) => {
                setPick({ mine, picked })
                saveSections(classroom.id, mine, picked)
              }}
            />
          )
        }
        notice={
          hasSections &&
          !mySection && (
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
        editable={editable}
        view={view}
        date={date}
        onViewChange={(next) => {
          saveRoutineView(next)
          setParam('view', next)
        }}
        onDateChange={(next) => {
          setParam('date', next)
        }}
        onAddCourses={() => {
          void navigate(`/c/${classroom.id}/courses`)
        }}
      />
      {hasSections && (
        <SectionPickerDialog
          classroomId={classroom.id}
          sections={schedule.sections}
          mySectionId={mine}
          open={picker.open}
          onOpenChange={picker.onOpenChange}
        />
      )}
    </>
  )
}
