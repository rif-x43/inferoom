import { SearchX } from 'lucide-react'
import { Link, Outlet, useParams } from 'react-router'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useClassroom } from '@/features/classrooms/hooks/useClassrooms'
import { errorMessage } from '@/lib/errors'

export function ClassroomLayout() {
  const { classroomId = '' } = useParams()
  const classroom = useClassroom(classroomId)

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 lg:py-12">
      {classroom.isPending && (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      )}
      {classroom.isError && (
        <ErrorState
          message={errorMessage(classroom.error)}
          onRetry={() => void classroom.refetch()}
        />
      )}
      {classroom.isSuccess && !classroom.data && (
        <EmptyState
          icon={SearchX}
          title="Classroom not found"
          message="It may have been deleted, or you're no longer a member."
          action={
            <Button asChild className="rounded-full">
              <Link to="/">Back to my classrooms</Link>
            </Button>
          }
        />
      )}
      {classroom.data && <Outlet context={classroom.data} />}
    </div>
  )
}
