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
import {
  scopeForFilter,
  sectionLabel,
  sortSections,
  type SectionFilter,
} from '@/features/routine/model'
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
          <PageHeader title="Routine" description={classroom.name} />
          <div className="space-y-3" aria-busy="true" aria-label="Loading routine">
            <Skeleton className="h-9 w-56 rounded-full" />
            <Skeleton className="h-[28rem] rounded-3xl" />
          </div>
        </>
      ) : schedule.isError || mySection.isError ? (
        <>
          <PageHeader title="Routine" description={classroom.name} />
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

  const scope = scopeForFilter(filter, mySection?.id ?? null, schedule.sections)
  const setParam = (key: 'tab' | 'view', value: string | null) => {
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

  const routine = (
    <div className="space-y-4">
      {hasSections && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {mySection ? (
              <>
                You're in{' '}
                <span className="font-medium text-foreground">{sectionLabel(mySection)}</span>{' '}
                ·{' '}
              </>
            ) : (
              'Pick your section to see just your classes · '
            )}
            <button
              type="button"
              className="font-medium text-accent underline-offset-4 hover:underline"
              onClick={() => {
                setPickerOpen(true)
              }}
            >
              {mySection ? 'Change' : 'Pick section'}
            </button>
          </p>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full rounded-full sm:w-56" aria-label="Show classes for">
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
        </div>
      )}
      <RoutineView
        classroomId={classroom.id}
        schedule={schedule}
        scope={scope}
        editable={editable}
        view={view}
        onViewChange={(next) => {
          setParam('view', next)
        }}
        onAddCourses={() => {
          setTab('courses')
        }}
      />
    </div>
  )

  return (
    <>
      <PageHeader title="Routine" description={classroom.name} />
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
