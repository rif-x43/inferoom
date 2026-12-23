import { ArrowDownUp, ChevronRight, Plus, Ticket } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { ClassroomAvatar } from '@/components/ClassroomAvatar'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useZonedNow } from '@/hooks/useZonedNow'
import { useUser } from '@/features/auth/hooks/useAuth'
import type { MyClassroom, MySection } from '@/features/classrooms/api/classrooms'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { useMyClassrooms, useMySections } from '@/features/classrooms/hooks/useClassrooms'
import { useCalendarRange } from '@/features/calendar/hooks/useCalendarRange'
import {
  actualStart,
  changeShortLabel,
  changeTone,
  changeToneClass,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { JoinByCodeDialog } from '@/features/invites/components/JoinByCodeDialog'
import {
  classroomsOpenedAt,
  isClassroomSort,
  saveClassroomSort,
  savedClassroomSort,
  type ClassroomSort,
} from '@/layouts/shellState'
import { isOnboarded } from '@/features/onboarding/onboarding'
import { sectionLabel } from '@/features/routine/model'
import { errorMessage } from '@/lib/errors'
import { roleLabel } from '@/lib/roles'
import { formatClock } from '@/lib/time'
import { cn } from '@/lib/utils'

/** The list's one-line "next class" uses the device zone: one request covers every classroom. */
const DEVICE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone

const SORTS: { value: ClassroomSort; label: string }[] = [
  { value: 'joined', label: 'Recently joined' },
  { value: 'opened', label: 'Recently opened' },
  { value: 'name', label: 'Name' },
]

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

function sortClassrooms(classrooms: MyClassroom[], sort: ClassroomSort) {
  // The list arrives newest-joined first.
  if (sort === 'joined') return classrooms
  if (sort === 'name') return classrooms.toSorted((a, b) => byName.compare(a.name, b.name))
  // Opened on this device; never-opened ones keep joined order after them.
  const opened = classroomsOpenedAt()
  return classrooms.toSorted((a, b) => (opened[b.id] ?? 0) - (opened[a.id] ?? 0))
}

/** Home after sign-in: every classroom I'm in, with create and join. */
export function ClassroomsPage() {
  const user = useUser()
  const classrooms = useMyClassrooms()
  const hasAny = classrooms.isSuccess && classrooms.data.length > 0

  if (classrooms.isSuccess && !hasAny && !isOnboarded(user.id)) {
    return <Navigate to="/welcome" replace />
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-page py-6 md:py-10">
      <PageHeader title="Classrooms" actions={hasAny && <ClassroomActions />} />
      {classrooms.isPending ? (
        <ListSkeleton />
      ) : classrooms.isError ? (
        <ErrorState
          message={errorMessage(classrooms.error)}
          onRetry={() => void classrooms.refetch()}
        />
      ) : classrooms.data.length === 0 ? (
        <EmptyState
          title="Join your first classroom"
          message="Use the code or link your CR shared. If you're the CR, create one and invite your batch."
          action={<ClassroomActions />}
        />
      ) : (
        <ClassroomList classrooms={classrooms.data} />
      )}
    </div>
  )
}

function ClassroomActions() {
  return (
    <>
      <JoinByCodeDialog
        trigger={
          <Button variant="outline">
            <Ticket />
            Join with code
          </Button>
        }
      />
      <CreateClassroomDialog
        trigger={
          <Button>
            <Plus />
            Create
          </Button>
        }
      />
    </>
  )
}

function ListSkeleton() {
  return (
    <ul className="divide-y border-y" aria-busy="true" aria-label="Loading classrooms">
      {[0, 1].map((i) => (
        <li key={i} className="flex items-center gap-4 py-4">
          <Skeleton className="size-11 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function ClassroomList({ classrooms }: { classrooms: MyClassroom[] }) {
  const [sort, setSort] = useState(savedClassroomSort)
  const sorted = useMemo(() => sortClassrooms(classrooms, sort), [classrooms, sort])
  const now = useZonedNow(DEVICE_TZ)
  const sections = useMySections()
  const today = useCalendarRange(
    classrooms.map((c) => c.id),
    now.date,
    now.date,
    'mine',
  )

  return (
    <div className="space-y-3">
      {classrooms.length > 1 && (
        <div className="flex justify-end">
          <Select
            value={sort}
            onValueChange={(v) => {
              if (!isClassroomSort(v)) return
              setSort(v)
              saveClassroomSort(v)
            }}
          >
            <SelectTrigger aria-label="Sort classrooms">
              <ArrowDownUp aria-hidden="true" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <ul className="divide-y border-y" aria-label="Your classrooms">
        {sorted.map((c) => (
          <ClassroomRow
            key={c.id}
            classroom={c}
            section={sections.data?.[c.id]}
            today={today.data?.filter((o) => o.classroomId === c.id)}
            nowMinutes={now.minutes}
          />
        ))}
      </ul>
    </div>
  )
}

function ClassroomRow({
  classroom,
  section,
  today,
  nowMinutes,
}: {
  classroom: MyClassroom
  /** undefined while loading; null when no section is picked. */
  section: MySection | null | undefined
  /** undefined while loading or when today's classes couldn't load. */
  today: Occurrence[] | undefined
  nowMinutes: number
}) {
  const meta = [
    roleLabel[classroom.role],
    section === null ? 'No section picked' : section && sectionLabel(section),
    `${String(classroom.member_count)} ${classroom.member_count === 1 ? 'member' : 'members'}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li>
      <Link
        to={`/c/${classroom.id}`}
        className="-mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-hover active:bg-pressed"
      >
        <ClassroomAvatar id={classroom.id} name={classroom.name} className="size-11 text-sm" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-pretty">{classroom.name}</span>
          <span className="block text-sm text-muted-foreground">{meta}</span>
          {today ? (
            <TodayLine today={today} nowMinutes={nowMinutes} />
          ) : (
            <Skeleton className="mt-1 h-4 w-40" />
          )}
        </span>
        <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
      </Link>
    </li>
  )
}

/** One quiet line: the class on now, the next one, or why there's none. */
function TodayLine({ today, nowMinutes }: { today: Occurrence[]; nowMinutes: number }) {
  const holiday = today.find((o) => o.kind === 'holiday')
  const summary = summarizeDay(
    today.filter((o) => o.kind === 'class' && o.start !== null),
    nowMinutes,
  )
  const o = summary.current ?? summary.next

  let text: string
  if (o) {
    const code = o.course?.code ?? o.title
    text = summary.current
      ? `Now: ${code} until ${formatClock(o.end ?? actualStart(o))}`
      : `Next: ${code} at ${formatClock(actualStart(o))}`
    if (o.room) text += ` · ${o.room}`
  } else if (holiday) {
    text = `No classes today: ${holiday.title}`
  } else {
    text = summary.count > 0 ? 'Done for today' : 'No classes today'
  }

  return (
    <span className="mt-1 block text-sm text-faint tabular-nums">
      {text}
      {o?.change && (
        <span className={cn('font-semibold', changeToneClass[changeTone(o.change)])}>
          {' '}
          · {o.change.kind === 'room' ? 'Room changed' : changeShortLabel(o.change)}
        </span>
      )}
    </span>
  )
}
