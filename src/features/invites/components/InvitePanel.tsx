import { Check, Copy, Link2Off, Loader2, QrCode, RefreshCw, Share2 } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { toast } from 'sonner'
import { ErrorState } from '@/components/states/ErrorState'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatInviteCode, inviteUrl, type ActiveInvite } from '@/features/invites/api/invites'
import { RegenerateInviteDialog } from '@/features/invites/components/RegenerateInviteDialog'
import { useActiveInvite, useRevokeInvite } from '@/features/invites/hooks/useInvites'
import { errorMessage } from '@/lib/errors'

const InviteQr = lazy(async () => ({
  default: (await import('@/features/invites/components/InviteQr')).InviteQr,
}))

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

function inviteStatus(invite: ActiveInvite): { text: string; usable: boolean } {
  const expired = invite.expires_at !== null && new Date(invite.expires_at) <= new Date()
  const usedUp = invite.max_uses !== null && invite.use_count >= invite.max_uses
  const uses =
    invite.max_uses === null
      ? `Used ${invite.use_count} ${invite.use_count === 1 ? 'time' : 'times'}`
      : `${invite.use_count} of ${invite.max_uses} uses`

  if (expired) return { text: `Expired · ${uses}`, usable: false }
  if (usedUp) return { text: `Used up · ${uses}`, usable: false }
  const expiry = invite.expires_at
    ? `Expires ${dateFormat.format(new Date(invite.expires_at))}`
    : 'Never expires'
  return { text: `${expiry} · ${uses}`, usable: true }
}

export function InvitePanel({ classroomId }: { classroomId: string }) {
  const invite = useActiveInvite(classroomId)

  if (invite.isPending) return <Skeleton className="h-44 rounded-2xl" />
  if (invite.isLoadingError) {
    return (
      <ErrorState
        title="Couldn't load the invite"
        message={errorMessage(invite.error)}
        onRetry={() => void invite.refetch()}
      />
    )
  }

  if (!invite.data) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border bg-card p-6">
        <div className="space-y-1">
          <p className="font-semibold">No active invite</p>
          <p className="text-sm text-muted-foreground">
            Create a link or code so your classmates can join.
          </p>
        </div>
        <RegenerateInviteDialog classroomId={classroomId} label="Create invite" />
      </div>
    )
  }

  return <ActiveInviteCard classroomId={classroomId} invite={invite.data} />
}

function ActiveInviteCard({ classroomId, invite }: { classroomId: string; invite: ActiveInvite }) {
  const [copied, setCopied] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const revoke = useRevokeInvite(classroomId)
  const url = inviteUrl(invite.code)
  const status = inviteStatus(invite)
  const canShare = typeof navigator.share === 'function'

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      toast.error("Couldn't copy. Long-press the link to copy it instead.")
    }
  }

  async function share() {
    try {
      await navigator.share({ title: 'Join my classroom on Inferoom', url })
    } catch {
      // The user closed the share sheet.
    }
  }

  return (
    <div className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Invite code
          </p>
          <p className="font-mono text-3xl font-semibold tracking-[0.15em]">
            {formatInviteCode(invite.code)}
          </p>
          <p className={status.usable ? 'text-sm text-muted-foreground' : 'text-warning text-sm'}>
            {status.text}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="rounded-full"
          onClick={() => {
            setShowQr((v) => !v)
          }}
          aria-expanded={showQr}
        >
          <QrCode />
          {showQr ? 'Hide QR' : 'Show QR'}
        </Button>
      </div>

      {showQr && (
        <div className="flex justify-center">
          <Suspense fallback={<Skeleton className="size-56 rounded-2xl" />}>
            <InviteQr value={url} />
          </Suspense>
        </div>
      )}

      <div className="flex items-center gap-2 rounded-full border bg-background p-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground select-all">
          {url}
        </span>
        <Button size="sm" className="rounded-full" onClick={() => void copy()}>
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {canShare && (
          <Button variant="secondary" className="rounded-full" onClick={() => void share()}>
            <Share2 />
            Share
          </Button>
        )}
        <RegenerateInviteDialog
          classroomId={classroomId}
          label="New code"
          icon={<RefreshCw />}
          description="The current code and link will stop working."
        />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="rounded-full text-destructive">
              <Link2Off />
              Revoke
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Revoke this invite?</AlertDialogTitle>
              <AlertDialogDescription>
                Nobody new can join with this code or link. Current members stay.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  revoke.mutate(invite.id, {
                    onError: (error) => toast.error(errorMessage(error)),
                    onSuccess: () => toast.success('Invite revoked'),
                  })
                }}
              >
                {revoke.isPending && <Loader2 className="animate-spin" />}
                Revoke invite
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
