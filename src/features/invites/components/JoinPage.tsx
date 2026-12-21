import { Loader2, TicketX, Users } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { normalizeInviteCode } from '@/features/invites/api/invites'
import { useInvitePreview, useJoinClassroom } from '@/features/invites/hooks/useInvites'
import { errorMessage } from '@/lib/errors'
import { rememberNextPath } from '@/lib/redirect'

/** Public: works before sign-in so the link preview builds trust before asking for login. */
export function JoinPage() {
  const code = normalizeInviteCode(useParams().code ?? '')
  const { status } = useAuth()
  const navigate = useNavigate()
  const preview = useInvitePreview(code)
  const join = useJoinClassroom()

  function signInToJoin() {
    rememberNextPath(`/join/${code}`)
    void navigate('/login')
  }

  function joinNow() {
    join.mutate(code, {
      onSuccess: (classroomId) => void navigate(`/c/${classroomId}`, { replace: true }),
    })
  }

  return (
    <div className="flex min-h-dvh flex-col items-center px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <Link to="/" aria-label="Inferoom home">
        <Logo variant="lockup" decorative className="h-7" />
      </Link>

      <main className="my-auto w-full max-w-sm py-10">
        {preview.isPending && <Skeleton className="h-64 rounded-3xl" aria-busy="true" />}

        {preview.isError && (
          <ErrorState
            message={errorMessage(preview.error)}
            onRetry={() => void preview.refetch()}
          />
        )}

        {preview.isSuccess && !preview.data && (
          <EmptyState
            icon={TicketX}
            title="This invite doesn't work"
            message="It may have expired, been used up or been replaced. Ask your CR for a fresh link."
            action={
              <Button asChild variant="secondary" className="rounded-full">
                <Link to="/">Go to Inferoom</Link>
              </Button>
            }
          />
        )}

        {preview.data && (
          <div className="space-y-6 rounded-3xl border bg-card p-6 text-center">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">You're invited to join</p>
              <h1 className="text-3xl font-bold tracking-tight text-balance">
                {preview.data.name}
              </h1>
              <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
                <Users className="size-4" />
                {preview.data.member_count} {preview.data.member_count === 1 ? 'member' : 'members'}
              </p>
            </div>

            {join.isError && (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage(join.error)}
              </p>
            )}

            {status === 'signedIn' ? (
              <Button
                size="lg"
                className="h-12 w-full rounded-full"
                onClick={joinNow}
                disabled={join.isPending}
              >
                {join.isPending && <Loader2 className="animate-spin" />}
                Join classroom
              </Button>
            ) : (
              <Button
                size="lg"
                className="h-12 w-full rounded-full"
                onClick={signInToJoin}
                disabled={status === 'loading'}
              >
                Sign in to join
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
