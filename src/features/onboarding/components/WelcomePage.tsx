import { ArrowLeft, Loader2, Plus } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { SplashScreen } from '@/components/brand/SplashScreen'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useUser } from '@/features/auth/hooks/useAuth'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { JoinCodeForm } from '@/features/invites/components/JoinCodeForm'
import { markOnboarded } from '@/features/onboarding/onboarding'
import { FULL_NAME_MAX } from '@/features/profile/api/profile'
import { useMyProfile, useUpdateFullName } from '@/features/profile/hooks/useMyProfile'
import { errorMessage } from '@/lib/errors'

/** First run: confirm the name classmates see, then join or create a classroom. */
export function WelcomePage() {
  const profile = useMyProfile()
  const [step, setStep] = useState<'name' | 'classroom'>('name')

  if (profile.isPending) return <SplashScreen />

  return (
    <div className="flex min-h-dvh flex-col bg-background px-page pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Logo variant="lockup" className="h-7 self-start" />
      <main className="mx-auto my-auto w-full max-w-sm py-10">
        {profile.isError ? (
          <ErrorState
            message={errorMessage(profile.error)}
            onRetry={() => void profile.refetch()}
          />
        ) : step === 'name' ? (
          <NameStep
            initial={profile.data.full_name}
            onDone={() => {
              setStep('classroom')
            }}
          />
        ) : (
          <ClassroomStep
            onBack={() => {
              setStep('name')
            }}
          />
        )}
      </main>
    </div>
  )
}

function StepLabel({ step }: { step: 1 | 2 }) {
  return <p className="text-sm font-semibold text-accent">Step {step} of 2</p>
}

function NameStep({ initial, onDone }: { initial: string; onDone: () => void }) {
  const [name, setName] = useState(initial)
  const save = useUpdateFullName()
  const trimmed = name.trim()

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trimmed) return
    if (trimmed === initial.trim()) {
      onDone()
      return
    }
    save.mutate(trimmed, { onSuccess: onDone })
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      <div className="space-y-2">
        <StepLabel step={1} />
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          What should classmates call you?
        </h1>
        <p className="text-muted-foreground">
          Shown in member lists and chat. Your email stays private.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="full-name">Your name</Label>
        <Input
          id="full-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
          }}
          maxLength={FULL_NAME_MAX}
          autoComplete="name"
          autoFocus
          required
          aria-invalid={save.isError}
          aria-describedby={save.isError ? 'full-name-error' : undefined}
          className="h-12 text-base"
        />
        {save.isError && (
          <p id="full-name-error" role="alert" className="text-sm text-destructive">
            {errorMessage(save.error)}
          </p>
        )}
      </div>
      <Button
        type="submit"
        size="lg"
        className="w-full rounded-full"
        disabled={!trimmed || save.isPending}
      >
        {save.isPending && <Loader2 className="animate-spin" />}
        Continue
      </Button>
    </form>
  )
}

function ClassroomStep({ onBack }: { onBack: () => void }) {
  const user = useUser()
  const navigate = useNavigate()
  const finish = () => {
    markOnboarded(user.id)
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <StepLabel step={2} />
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Join your classroom</h1>
        <p className="text-muted-foreground">
          Enter the code your CR shared. Opening their invite link works too.
        </p>
      </div>

      <JoinCodeForm
        autoFocus
        onJoined={(classroomId) => {
          finish()
          void navigate(`/c/${classroomId}`, { replace: true })
        }}
      />

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">or, if you're the CR</span>
        <Separator className="flex-1" />
      </div>

      <CreateClassroomDialog
        onOpenChange={(open) => {
          // Creating navigates to the new classroom; count the step done once it's open.
          if (open) finish()
        }}
        trigger={
          <Button variant="outline" size="lg" className="w-full rounded-full">
            <Plus />
            Create a classroom
          </Button>
        }
      />

      <div className="flex items-center justify-between text-sm">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft />
          Back
        </Button>
        <Link
          to="/"
          replace
          onClick={finish}
          className="rounded-md px-2 py-1 text-muted-foreground hover:text-foreground"
        >
          Skip for now
        </Link>
      </div>
    </div>
  )
}
