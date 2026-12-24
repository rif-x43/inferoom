import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  isNotPlatformAdmin,
  type AdminClassroom,
  type AdminDay,
  type AdminOverview,
} from '@/features/admin/api/admin'
import { AdminClassroomList } from '@/features/admin/components/AdminClassroomList'
import { DailyBars } from '@/features/admin/components/DailyBars'
import { StatTile } from '@/features/admin/components/StatTile'
import { UsageMeter } from '@/features/admin/components/UsageMeter'
import { formatCount, postedInline } from '@/features/admin/format'
import {
  useAdminClassrooms,
  useAdminDaily,
  useAdminOverview,
  useIsPlatformAdmin,
} from '@/features/admin/hooks/useAdmin'
import { errorMessage } from '@/lib/errors'
import { queryKeys } from '@/lib/queryKeys'

// Supabase free plan allowances. Check them again if the plan or its limits change.
const FREE_DATABASE_BYTES = 500 * 1024 ** 2
const FREE_STORAGE_BYTES = 1024 ** 3

/** Inferoom-wide numbers for platform admins. Everyone else is told it isn't for them. */
export function AdminPage() {
  const queryClient = useQueryClient()
  const isAdmin = useIsPlatformAdmin()
  const allowed = isAdmin.data === true
  const overview = useAdminOverview(allowed)
  const daily = useAdminDaily(allowed)
  const classrooms = useAdminClassrooms(allowed)
  const queries = [overview, daily, classrooms]
  const failed = queries.find((q) => q.isError)
  const fetching = queries.some((q) => q.isFetching)

  let body: ReactNode
  if (isAdmin.isPending) {
    body = <StatsSkeleton />
  } else if (isAdmin.isError) {
    body = (
      <ErrorState
        message={errorMessage(isAdmin.error)}
        onRetry={() => {
          void isAdmin.refetch()
        }}
      />
    )
  } else if (!allowed || (failed && isNotPlatformAdmin(failed.error))) {
    body = <NotAdmin />
  } else if (failed) {
    body = (
      <ErrorState
        message={errorMessage(failed.error)}
        onRetry={() => {
          for (const q of queries) if (q.isError) void q.refetch()
        }}
      />
    )
  } else if (overview.data && daily.data && classrooms.data) {
    body = <Stats overview={overview.data} days={daily.data} classrooms={classrooms.data} />
  } else {
    body = <StatsSkeleton />
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 px-page py-6 md:py-8">
      <PageHeader
        title="Admin"
        context={
          overview.data
            ? `All of Inferoom · updated ${postedInline(new Date(overview.dataUpdatedAt).toISOString())}`
            : 'All of Inferoom'
        }
        actions={
          allowed && (
            <Button
              variant="secondary"
              className="rounded-full"
              disabled={fetching}
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all })
              }}
            >
              <RefreshCw className={fetching ? 'animate-spin' : undefined} aria-hidden="true" />
              Refresh
            </Button>
          )
        }
      />
      {body}
    </div>
  )
}

function Stats({
  overview: o,
  days,
  classrooms,
}: {
  overview: AdminOverview
  days: AdminDay[]
  classrooms: AdminClassroom[]
}) {
  const perClassroom = o.classrooms > 0 ? o.memberships / o.classrooms : 0

  return (
    <>
      <Section title="People">
        <StatTile
          label="Users"
          value={formatCount(o.users)}
          note={`+${formatCount(o.users_new_7d)} this week`}
        />
        <StatTile
          label="Active this week"
          value={formatCount(o.users_active_7d)}
          note={`${formatCount(o.users_active_30d)} in 30 days`}
        />
        <StatTile
          label="Google sign-in"
          value={formatCount(o.users_google)}
          note={`${formatCount(o.users - o.users_google)} use an email code`}
        />
        <StatTile
          label="In no classroom"
          value={formatCount(o.users_without_classroom)}
          note="Signed up, never joined"
        />
      </Section>

      <section className="space-y-3" aria-label="Last 30 days">
        <SectionHeader title="Last 30 days" />
        <div className="grid gap-3 md:grid-cols-2">
          <DailyBars title="Sign-ups" days={days} field="signups" noun="sign-up" />
          <DailyBars
            title="Posts, events and status updates"
            days={days}
            field="activity"
            noun="item"
          />
        </div>
      </section>

      <Section title="Classrooms">
        <StatTile
          label="Classrooms"
          value={formatCount(o.classrooms)}
          note={`+${formatCount(o.classrooms_new_7d)} this week`}
        />
        <StatTile
          label="In use"
          value={formatCount(o.classrooms_in_use)}
          note="2 or more members"
        />
        <StatTile
          label="Not shared yet"
          value={formatCount(o.classrooms - o.classrooms_in_use)}
          note="Fewer than 2 members"
        />
        <StatTile
          label="Memberships"
          value={formatCount(o.memberships)}
          note={`${perClassroom.toFixed(1)} per classroom`}
        />
      </Section>

      <Section title="Content">
        <StatTile
          label="Announcements"
          value={formatCount(o.announcements)}
          note={`+${formatCount(o.announcements_7d)} this week`}
        />
        <StatTile
          label="Calendar events"
          value={formatCount(o.calendar_events)}
          note={`+${formatCount(o.calendar_events_7d)} this week`}
        />
        <StatTile
          label="Status updates"
          value={formatCount(o.status_updates)}
          note={`+${formatCount(o.status_updates_7d)} this week`}
        />
        <StatTile label="Classes in routines" value={formatCount(o.routine_classes)} />
      </Section>

      <section className="space-y-3" aria-label="Free tier">
        <SectionHeader title="Free tier" />
        <div className="grid gap-3 md:grid-cols-2">
          <UsageMeter label="Database" used={o.database_bytes} limit={FREE_DATABASE_BYTES} />
          <UsageMeter label="File storage" used={o.storage_bytes} limit={FREE_STORAGE_BYTES} />
        </div>
      </section>

      <section className="space-y-3" aria-label="Biggest classrooms">
        <SectionHeader title="Biggest classrooms" count={classrooms.length} />
        <AdminClassroomList classrooms={classrooms} />
      </section>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3" aria-label={title}>
      <SectionHeader title={title} />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</dl>
    </section>
  )
}

function StatsSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading stats">
      {[0, 1].map((group) => (
        <div key={group} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ))}
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  )
}

function NotAdmin() {
  return (
    <EmptyState
      title="This page is for Inferoom admins"
      message="It shows numbers across every classroom. If you should have access, ask the Inferoom team."
      action={
        <Button asChild variant="secondary" className="rounded-full">
          <Link to="/">Back to classrooms</Link>
        </Button>
      }
    />
  )
}
