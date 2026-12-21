import { GraduationCap, Plus, Ticket } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ClassroomCard } from '@/features/classrooms/components/ClassroomCard'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { JoinByCodeDialog } from '@/features/invites/components/JoinByCodeDialog'
import { errorMessage } from '@/lib/errors'

function Actions() {
  return (
    <>
      <JoinByCodeDialog
        trigger={
          <Button variant="secondary" className="rounded-full">
            <Ticket />
            Join with code
          </Button>
        }
      />
      <CreateClassroomDialog
        trigger={
          <Button className="rounded-full">
            <Plus />
            Create
          </Button>
        }
      />
    </>
  )
}

export function DashboardPage() {
  const classrooms = useMyClassrooms()

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-8 lg:py-12">
      <PageHeader
        title="Your classrooms"
        description="Everything for your sections, one tap away."
        actions={classrooms.data?.length ? <Actions /> : undefined}
      />

      {classrooms.isPending && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-3xl" />
          ))}
        </div>
      )}

      {classrooms.isError && (
        <ErrorState
          message={errorMessage(classrooms.error)}
          onRetry={() => void classrooms.refetch()}
        />
      )}

      {classrooms.data?.length === 0 && (
        <EmptyState
          icon={GraduationCap}
          title="No classrooms yet"
          message="Join your section with the code or link your CR shared, or create a classroom if you're the CR."
          action={<Actions />}
          className="rounded-3xl border border-dashed bg-card/40"
        />
      )}

      {classrooms.data && classrooms.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classrooms.data.map((c) => (
            <ClassroomCard key={c.id} classroom={c} />
          ))}
        </div>
      )}
    </div>
  )
}
