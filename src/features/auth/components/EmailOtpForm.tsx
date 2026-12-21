import { useMutation } from '@tanstack/react-query'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import {
  authErrorMessage,
  OTP_LENGTH,
  OTP_RESEND_SECONDS,
  sendEmailOtp,
  verifyEmailOtp,
} from '@/features/auth/api/auth'
import { useCountdown } from '@/features/auth/hooks/useCountdown'

export function EmailOtpForm() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [resendAt, setResendAt] = useState(0)
  const secondsLeft = useCountdown(resendAt)

  const send = useMutation({
    mutationFn: sendEmailOtp,
    onSuccess: (_data, address) => {
      setSentTo(address)
      setCode('')
      setResendAt(Date.now() + OTP_RESEND_SECONDS * 1000)
    },
  })

  const verify = useMutation({
    mutationFn: (token: string) => verifyEmailOtp(sentTo ?? '', token),
    // Success is handled by the auth listener, which redirects.
    onError: () => {
      setCode('')
    },
  })

  function submitEmail(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim().toLowerCase()
    if (address) send.mutate(address)
  }

  function submitCode(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (code.length === OTP_LENGTH) verify.mutate(code)
  }

  if (!sentTo) {
    return (
      <form onSubmit={submitEmail} className="space-y-3" noValidate>
        <Label htmlFor="email" className="text-muted-foreground">
          Email
        </Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@aust.edu"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
          }}
          aria-invalid={send.isError}
          aria-describedby={send.isError ? 'email-error' : undefined}
          className="h-12 rounded-xl px-4 text-[15px]"
          required
        />
        {send.isError && (
          <p id="email-error" role="alert" className="text-sm text-destructive">
            {authErrorMessage(send.error)}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          className="h-12 w-full rounded-full text-[15px]"
          disabled={send.isPending || !email.trim()}
        >
          {send.isPending && <Loader2 className="animate-spin" />}
          Email me a code
        </Button>
      </form>
    )
  }

  return (
    <form
      onSubmit={submitCode}
      className="animate-in space-y-5 duration-300 fade-in slide-in-from-bottom-2"
    >
      <div className="space-y-1">
        <p className="font-semibold">Check your inbox</p>
        <p className="text-sm text-muted-foreground">
          We sent a {OTP_LENGTH}-digit code to <span className="text-foreground">{sentTo}</span>.
        </p>
      </div>

      <InputOTP
        maxLength={OTP_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        value={code}
        onChange={setCode}
        onComplete={(value: string) => {
          verify.mutate(value)
        }}
        disabled={verify.isPending}
        aria-label="Sign-in code"
        aria-invalid={verify.isError}
        containerClassName="justify-center"
      >
        <InputOTPGroup>
          {Array.from({ length: OTP_LENGTH }, (_, i) => (
            <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
          ))}
        </InputOTPGroup>
      </InputOTP>

      {verify.isError && (
        <p role="alert" className="text-center text-sm text-destructive">
          {authErrorMessage(verify.error)}
        </p>
      )}
      {send.isError && (
        <p role="alert" className="text-center text-sm text-destructive">
          {authErrorMessage(send.error)}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        className="h-12 w-full rounded-full text-[15px]"
        disabled={verify.isPending || code.length !== OTP_LENGTH}
      >
        {verify.isPending && <Loader2 className="animate-spin" />}
        Verify and sign in
      </Button>

      <div className="flex items-center justify-between text-sm">
        <Button
          type="button"
          variant="link"
          className="h-auto p-0 text-muted-foreground"
          onClick={() => {
            setSentTo(null)
            verify.reset()
            send.reset()
          }}
        >
          <ArrowLeft />
          Different email
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          disabled={secondsLeft > 0 || send.isPending}
          onClick={() => {
            verify.reset()
            send.mutate(sentTo)
          }}
        >
          {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Resend code'}
        </Button>
      </div>
    </form>
  )
}
