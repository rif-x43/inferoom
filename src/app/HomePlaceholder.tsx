import { Button } from '@/components/ui/button'
import { signOut } from '@/features/auth/api/auth'
import { useUser } from '@/features/auth/hooks/useAuth'

// Temporary until the app shell lands.
export function HomePlaceholder() {
  const user = useUser()
  return (
    <main className="grid min-h-dvh place-items-center gap-4 p-6 text-center">
      <p>Signed in as {user.email}</p>
      <Button variant="secondary" onClick={() => void signOut()}>
        Sign out
      </Button>
    </main>
  )
}
