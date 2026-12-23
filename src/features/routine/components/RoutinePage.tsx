import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { Schedule } from '@/features/routine/api/schedule'
import { CoursesPanel } from '@/features/routine/components/CoursesPanel'
import { RoutineView, type RoutineViewMode } from '@/features/routine/components/RoutineView'
import { SectionPickerDialog } from '@/features/routine/components/SectionPickerDialog'
import { SectionsPanel } from '@/features/routine/components/SectionsPanel'
import { useMySection, useSchedule } from '@/features/routine/hooks/useSchedule'
import type { SectionFilter } from '@/features/calendar/api/calendar'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'

const TABS = ['routine', 'courses', 'sections'] as const
type Tab = (typeof TABS)[number]
const isTab = (value: string | null): value is Tab => TABS.some((t) => t === value)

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
  const tabParam = searchParams.get('tab')
  const tab: Tab = editable && isTab(tabParam) ? tabParam : 'routine'
  const viewParam = searchParams.get('view')
  // Members live in the day view; editors usually work on the whole week.
  const view: RoutineViewMode =
    viewParam === 'day' || viewParam === 'week' ? viewParam : editable ? 'week' : 'day'
  const [filter, setFilter] = useState<SectionFilter>(editable ? 'all' : 'mine')

  const hasSections = schedule.sections.length > 0
  const mySection = schedule.sections.find((s) => s.id === mySectionId)
  // Ask once per classroom on this device; the "Pick section" link stays available.
  const promptKey = `inferoom:section-prompted:${classroom.id}`
  const [pickerOpen, setPickerOpen] = useState(
    () => hasSections && !mySection && localStorage.getItem(promptKey) === null,
  )
  const closePicker = (open: boolean) => {
    setPickerOpen(open)
    if (!open) localStorage.setItem(promptKey, '1')
  }

  const setParam = (key: 'tab' | 'view' | 'date', value: string | null) => {
    setSearchParams(
      (params) => {
        if (value === null) params.delete(key)
        else params.set(key, value)
        return params
      },
      { replace: true },
    )
  }
  const setTab = (next: string) => {
    setParam('tab', next === 'routine' ? null : next)
  }
  const dateParam = searchParams.get('date')
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null

  const sectionLine = hasSections ? (
    <>
      {mySection ? (
        <>
          You're in <span className="text-foreground">{sectionLabel(mySection)}</span> ·{' '}
        </>
      ) : (
        'Pick your section to see just your classes · '
      )}
      <button
        type="button"
        className="cursor-pointer font-semibold text-accent underline-offset-4 hover:underline"
        onClick={() => {
          setPickerOpen(true)
        }}
      >
        {mySection ? 'Change section' : 'Pick section'}
      </button>
    </>
  ) : undefined

  const filterControl = hasSections ? (
    <Select value={filter} onValueChange={setFilter}>
      <SelectTrigger className="w-44 rounded-full sm:w-48" aria-label="Show classes for">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="mine">
          {mySection ? `My classes (${mySection.name})` : 'My classes (whole batch)'}
        </SelectItem>
        <SelectItem value="all">All sections</SelectItem>
        {sortSections(schedule.sections).map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {sectionLabel(s)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : undefined

  const routine = (
    <RoutineView
      classroomId={classroom.id}
      schedule={schedule}
      filter={filter}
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
        setTab('courses')
      }}
    />
  )

  return (
    <>
      <PageHeader title="Routine" context={sectionLine} />
      {editable ? (
        <Tabs value={tab} onValueChange={setTab} className="gap-5">
          <TabsList className="rounded-full">
            <TabsTrigger value="routine" className="rounded-full px-4">
              Routine
            </TabsTrigger>
            <TabsTrigger value="courses" className="rounded-full px-4">
              Courses
            </TabsTrigger>
            <TabsTrigger value="sections" className="rounded-full px-4">
              Sections
            </TabsTrigger>
          </TabsList>
          <TabsContent value="routine">{routine}</TabsContent>
          <TabsContent value="courses">
            <CoursesPanel classroomId={classroom.id} schedule={schedule} />
          </TabsContent>
          <TabsContent value="sections">
            <SectionsPanel classroomId={classroom.id} schedule={schedule} />
          </TabsContent>
        </Tabs>
      ) : (
        routine
      )}
      {hasSections && (
        <SectionPickerDialog
          classroomId={classroom.id}
          sections={schedule.sections}
          mySectionId={mySection?.id ?? null}
          open={pickerOpen}
          onOpenChange={closePicker}
        />
      )}
    </>
  )
}
