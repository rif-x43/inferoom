import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { Schedule } from '@/features/routine/api/schedule'
import { RoutineView, type RoutineViewMode } from '@/features/routine/components/RoutineView'
import { SectionBadge } from '@/features/routine/components/SectionBadge'
import { MAX_PICKS, SectionChips } from '@/features/routine/components/SectionChips'
import type { Occurrence } from '@/features/calendar/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { visibleSections } from '@/features/routine/model'
import { SectionPickerDialog } from '@/features/routine/components/SectionPickerDialog'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import { useSectionPrompt } from '@/features/routine/hooks/useSectionPrompt'
import { errorMessage } from '@/lib/errors'
import { canModerate, roleLabel } from '@/lib/roles'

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
      ) : schedule.isError || mySection.isError ? (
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
  // Members live in the day view; editors usually work on the whole week.
  const view: RoutineViewMode =
    viewParam === 'day' || viewParam === 'week' ? viewParam : editable ? 'week' : 'day'
  const hasSections = schedule.sections.length > 0
  const mySection = schedule.sections.find((s) => s.id === mySectionId)
  // Everyone starts on their own group (whole-batch classes only, before they pick one).
  // Until they touch the chips the view follows the badge.
  const [picked, setPicked] = useState<string[] | null>(null)
  const shown = picked ?? (mySection ? [mySection.id] : [])
  const groupTone = comparisonTone(schedule.sections, shown)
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

  // Role and section as badges, like the dashboard; the section badge changes it.
  const badges = (
    <div className="mt-2 flex items-center justify-end gap-2">
      <Badge variant="secondary">{roleLabel[classroom.role]}</Badge>
      {hasSections && (
        <SectionBadge
          classroomId={classroom.id}
          sections={schedule.sections}
          mySection={mySection}
        />
      )}
    </div>
  )

  const filterControl = hasSections ? (
    <SectionChips
      sections={schedule.sections}
      mySection={mySection}
      picked={shown}
      onChange={setPicked}
    />
  ) : undefined

  const routine = (
    <RoutineView
      classroomId={classroom.id}
      schedule={schedule}
      visibleSections={hasSections ? visibleSections(schedule.sections, shown) : null}
      groupTone={groupTone}
      filterControl={filterControl}
      editable={editable}
      view={view}
      date={date}
      onViewChange={(next) => {
        setParam('view', next)
      }}
      onDateChange={(next) => {
        setParam('date', next)
      }}
      onAddCourses={() => {
        void navigate(`/c/${classroom.id}/courses`)
      }}
    />
  )

  return (
    <>
      <PageHeader title="Routine" context={badges} />
      {routine}
      {hasSections && (
        <SectionPickerDialog
          classroomId={classroom.id}
          sections={schedule.sections}
          mySectionId={mySection?.id ?? null}
          open={picker.open}
          onOpenChange={picker.onOpenChange}
        />
      )}
    </>
  )
}

/**
 * Comparing two groups: a class only one of them attends takes that group's tone (0 or
 * 1); whole-batch classes and ones both attend stay neutral (null). With fewer picks
 * there is nothing to compare, so classes keep their course colours (undefined).
 */
function comparisonTone(sections: ScheduleSection[], picked: readonly string[]) {
  if (picked.length !== MAX_PICKS) return undefined
  const seen = picked.map((id) => visibleSections(sections, [id]))
  return (o: Occurrence) => {
    if (o.sectionId === null) return null
    const in0 = seen[0]?.has(o.sectionId) ?? false
    const in1 = seen[1]?.has(o.sectionId) ?? false
    return in0 === in1 ? null : in0 ? 0 : 1
  }
}
