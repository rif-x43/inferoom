import { Loader2 } from 'lucide-react'
import { useState, type ReactNode, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { INVITE_CODE_LENGTH, normalizeInviteCode } from '@/features/invites/api/invites'
import { useJoinClassroom } from '@/features/invites/hooks/useInvites'
import { errorMessage } from '@/lib/errors'

type JoinCodeFormProps = {
  onJoined: (classroomId: string) => void
  /** Rendered above the field, e.g. a dialog header. */
  header?: ReactNode
  autoFocus?: boolean
}

/** The invite-code field and Join button, used in the dialog and in onboarding. */
export function JoinCodeForm({ onJoined, header, autoFocus = false }: JoinCodeFormProps) {
  const [code, setCode] = useState('')
  const join = useJoinClassroom()
  const normalized = normalizeInviteCode(code)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (normalized.length !== INVITE_CODE_LENGTH) return
    join.mutate(normalized, {
      onSuccess: (classroomId) => {
        setCode('')
        onJoined(classroomId)
      },
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {header}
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
          autoFocus={autoFocus}
          aria-invalid={join.isError}
          aria-describedby={join.isError ? 'invite-code-error' : undefined}
          className="h-12 text-center font-mono text-xl tracking-[0.3em]"
        />
      </div>
      {join.isError && (
        <p id="invite-code-error" role="alert" className="text-sm text-destructive">
          {errorMessage(join.error)}
        </p>
      )}
      <Button
        type="submit"
        className="w-full rounded-full"
        disabled={join.isPending || normalized.length !== INVITE_CODE_LENGTH}
      >
        {join.isPending && <Loader2 className="animate-spin" />}
        Join classroom
      </Button>
    </form>
  )
}
