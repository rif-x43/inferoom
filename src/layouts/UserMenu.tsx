import { Bug, Info, Keyboard, LogOut, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signOut } from '@/features/auth/api/auth'
import { useUser } from '@/features/auth/hooks/useAuth'
import { avatarSrc, useAvatarUrls } from '@/features/profile/hooks/useAvatarUrls'
import { useMyProfile } from '@/features/profile/hooks/useMyProfile'
import { reportProblemUrl } from '@/lib/contact'
import { errorMessage } from '@/lib/errors'
import { setShortcutsOpen } from '@/layouts/shellState'
import { useTheme, type ThemePreference } from '@/lib/theme'
import { cn } from '@/lib/utils'

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

const isThemePreference = (v: string): v is ThemePreference => THEMES.some((t) => t.value === v)

export function UserMenu({ showName = false }: { showName?: boolean }) {
  const user = useUser()
  const { data: profile } = useMyProfile()
  const theme = useTheme()
  // Never show the email as a name; onboarding asks for a display name.
  const name = profile?.full_name.trim() || 'You'
  const { pathname } = useLocation()
  const urls = useAvatarUrls([profile?.avatar_path])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            'h-auto rounded-full p-1',
            showName && 'w-full justify-start gap-3 rounded-lg p-2',
          )}
          aria-label={showName ? `${name}, account menu` : 'Account menu'}
        >
          <UserAvatar
            userId={user.id}
            name={name}
            src={profile ? avatarSrc(profile, urls.data) : null}
          />
          {showName && <span className="min-w-0 truncate text-sm font-semibold">{name}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to="/me">
            <UserRound />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme.preference}
          onValueChange={(v) => {
            if (isThemePreference(v)) theme.setPreference(v)
          }}
        >
          {THEMES.map((t) => (
            <DropdownMenuRadioItem key={t.value} value={t.value}>
              {t.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            setShortcutsOpen(true)
          }}
        >
          <Keyboard />
          Shortcuts
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/about">
            <Info />
            About Inferoom
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={reportProblemUrl(pathname)} target="_blank" rel="noopener noreferrer">
            <Bug />
            Report a problem
          </a>
        </DropdownMenuItem>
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
