import { Loader2 } from 'lucide-react'
import { useState, type ReactNode, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { INVITE_CODE_LENGTH, normalizeInviteCode } from '@/features/invites/api/invites'
import { useJoinClassroom } from '@/features/invites/hooks/useInvites'
import { errorMessage } from '@/lib/errors'

type DialogProps = {
  /** Opens the dialog itself; leave out and pass open/onOpenChange to control it. */
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function JoinByCodeDialog({ trigger, open: openProp, onOpenChange }: DialogProps) {
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  const join = useJoinClassroom()
  const normalized = normalizeInviteCode(code)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (normalized.length !== INVITE_CODE_LENGTH) return
    join.mutate(normalized, {
      onSuccess: (classroomId) => {
        setOpen(false)
        setCode('')
        void navigate(`/c/${classroomId}`)
      },
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) join.reset()
      }}
    >
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="rounded-2xl sm:max-w-sm">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-xl">Join with a code</DialogTitle>
            <DialogDescription>Ask your CR for the 8-character classroom code.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="invite-code">Invite code</Label>
            <Input
              id="invite-code"
              placeholder="ABCD-2345"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase())
              }}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              autoFocus
              aria-invalid={join.isError}
              className="h-12 text-center font-mono text-xl tracking-[0.3em]"
            />
          </div>
          {join.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(join.error)}
            </p>
          )}
          <DialogFooter>
            <Button
              type="submit"
              className="w-full rounded-full"
              disabled={join.isPending || normalized.length !== INVITE_CODE_LENGTH}
            >
              {join.isPending && <Loader2 className="animate-spin" />}
              Join classroom
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
