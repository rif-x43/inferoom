import {
  Bug,
  Info,
  Keyboard,
  LogOut,
  Monitor,
  Moon,
  Sun,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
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
import { AdminMenuItem } from '@/features/admin/components/AdminMenuItem'
import { signOut } from '@/features/auth/api/auth'
import { useUser } from '@/features/auth/hooks/useAuth'
import { avatarSrc, useAvatarUrls } from '@/features/profile/hooks/useAvatarUrls'
import { useMyProfile } from '@/features/profile/hooks/useMyProfile'
import { reportProblemUrl } from '@/lib/contact'
import { errorMessage } from '@/lib/errors'
import { railCell, railLabel, railRow } from '@/layouts/rail'
import { setShortcutsOpen } from '@/layouts/shellState'
import { switchTheme, useTheme, type ThemePreference } from '@/lib/theme'
import { cn } from '@/lib/utils'

const THEMES: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

const isThemePreference = (v: string): v is ThemePreference => THEMES.some((t) => t.value === v)

/** In the top bar: the avatar. In the sidebar (rail set): a row with the name. */
export function UserMenu({ rail }: { rail?: boolean }) {
  const user = useUser()
  const { data: profile } = useMyProfile()
  const theme = useTheme()
  // Never show the email as a name; onboarding asks for a display name.
  const name = profile?.full_name.trim() || 'You'
  const { pathname } = useLocation()
  const urls = useAvatarUrls([profile?.avatar_path])
  const avatar = (
    <UserAvatar userId={user.id} name={name} src={profile && avatarSrc(profile, urls.data)} />
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {rail === undefined ? (
          <Button variant="ghost" className="h-auto rounded-full p-1" aria-label="Account menu">
            {avatar}
          </Button>
        ) : (
          <button
            type="button"
            aria-label={`${name}, account menu`}
            className={cn(railRow, 'hover:bg-hover active:bg-pressed')}
          >
            <span className={railCell}>{avatar}</span>
            <span className={railLabel(rail, 'pl-1 font-semibold')}>{name}</span>
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to="/me">
            <UserRound />
            Profile
          </Link>
        </DropdownMenuItem>
        <AdminMenuItem />
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Theme
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme.preference}
          onValueChange={(v) => {
            if (isThemePreference(v)) switchTheme(v)
          }}
        >
          {THEMES.map((t) => (
            <DropdownMenuRadioItem key={t.value} value={t.value}>
              <t.icon aria-hidden="true" />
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
          <a href={reportProblemUrl(pathname)}>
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
