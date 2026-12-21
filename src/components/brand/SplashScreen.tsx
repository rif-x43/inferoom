import { Logo } from '@/components/brand/Logo'

/** Full-screen loading state: app boot, session restore, lazy route chunks. */
export function SplashScreen({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid min-h-dvh place-items-center">
      <Logo
        variant="mark"
        decorative
        className="size-10 animate-pulse motion-reduce:animate-none"
      />
      <span className="sr-only">{label}</span>
    </div>
  )
}
