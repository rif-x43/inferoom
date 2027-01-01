import { Search, WifiOff } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { useOffline } from '@/hooks/useOffline'
import { ClassroomSwitcher } from '@/layouts/ClassroomSwitcher'
import { UserMenu } from '@/layouts/UserMenu'

type TopBarProps = {
  classrooms: MyClassroom[] | undefined
  current: MyClassroom | undefined
  /** On a /c/:id route, even before the classroom list has loaded. */
  inClassroom: boolean
  onOpenPalette: () => void
}

export function MobileTopBar({ classrooms, current, inClassroom, onOpenPalette }: TopBarProps) {
  const offline = useOffline()
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 pt-safe backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center gap-1 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))]">
        {/* The mark leaves room for the classroom name; elsewhere the full lockup. */}
        <Link
          to="/"
          aria-label="Inferoom, your classrooms"
          className="flex h-control shrink-0 items-center px-2"
        >
          {inClassroom ? (
            <Logo variant="mark" decorative data-theme-origin className="size-6" />
          ) : (
            <Logo variant="lockup" decorative data-theme-origin className="h-6" />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          {current && classrooms && (
            <ClassroomSwitcher classrooms={classrooms} current={current} mode="phone" />
          )}
        </div>
        {/* Not a button, so no tap area: as far from Search as Search is from the avatar. */}
        {offline && (
          <WifiOff role="img" aria-label="Offline" className="mr-1 ml-2 size-4 shrink-0" />
        )}
        <Button variant="ghost" size="icon" aria-label="Search and jump" onClick={onOpenPalette}>
          <Search />
        </Button>
        <UserMenu />
      </div>
    </header>
  )
}
