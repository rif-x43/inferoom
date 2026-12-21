import { LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signOut } from '@/features/auth/api/auth'
import { useUser } from '@/features/auth/hooks/useAuth'
import { useMyProfile } from '@/features/profile/hooks/useMyProfile'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

export function UserMenu({ showName = false }: { showName?: boolean }) {
  const user = useUser()
  const { data: profile } = useMyProfile()
  const name = profile?.full_name ?? user.email ?? 'You'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            'h-auto rounded-full p-1',
            showName && 'w-full justify-start gap-3 rounded-2xl px-2 py-2',
          )}
          aria-label="Account menu"
        >
          <UserAvatar name={name} src={profile?.avatar_url ?? null} />
          {showName && (
            <span className="min-w-0 text-left">
              <span className="block truncate text-sm font-semibold">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate font-normal">
          <span className="block truncate font-semibold">{name}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            signOut().catch((error: unknown) => toast.error(errorMessage(error)))
          }}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
