import { useEffect } from 'react'
import { isRouteErrorResponse, Link, useLocation, useRouteError } from 'react-router'
import { firstAttempt, isChunkLoadError, reloadToLatest } from '@/app/staleChunk'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { reportProblemUrl } from '@/lib/contact'

/** Last-resort boundary: a crashed screen or a failed lazy chunk (e.g. after a deploy). */
export function RouteError() {
  const error = useRouteError()
  const { pathname } = useLocation()
  const chunkFailed = isChunkLoadError(error)

  // A deploy replaced the screen's file: move to the new version without asking, once.
  useEffect(() => {
    if (isChunkLoadError(error) && firstAttempt(error)) void reloadToLatest(error)
  }, [error])

  const message = chunkFailed
    ? 'A newer version of Inferoom is available. Reload to continue.'
    : isRouteErrorResponse(error)
      ? `${error.status} ${error.statusText}`
      : 'Something broke on this screen.'

  return (
    <div className="grid min-h-dvh place-items-center">
      <ErrorState
        title={chunkFailed ? 'Update available' : 'Something went wrong'}
        message={message}
        onRetry={() => {
          if (isChunkLoadError(error)) void reloadToLatest(error)
          else window.location.reload()
        }}
        action={
          <>
            <Button asChild variant="ghost" className="rounded-full">
              <Link to="/">Go home</Link>
            </Button>
            {!chunkFailed && (
              <Button asChild variant="ghost" className="rounded-full">
                <a
                  href={reportProblemUrl(
                    pathname,
                    error instanceof Error ? error.message : message,
                  )}
                >
                  Report it
                </a>
              </Button>
            )}
          </>
        }
      />
    </div>
  )
}
