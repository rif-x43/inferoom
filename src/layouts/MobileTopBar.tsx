import { Search } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { ClassroomSwitcher } from '@/layouts/ClassroomSwitcher'
import { UserMenu } from '@/layouts/UserMenu'

type TopBarProps = {
  classrooms: MyClassroom[] | undefined
  current: MyClassroom | undefined
  onOpenPalette: () => void
}

export function MobileTopBar({ classrooms, current, onOpenPalette }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 pt-safe backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center gap-1 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))]">
        <Link
          to="/"
          aria-label="Inferoom, your classrooms"
          className="grid size-control shrink-0 place-items-center"
        >
          <Logo variant="mark" decorative className="size-6" />
        </Link>
        <div className="min-w-0 flex-1">
          {current && classrooms && (
            <ClassroomSwitcher classrooms={classrooms} current={current} mode="phone" />
          )}
        </div>
        <Button variant="ghost" size="icon" aria-label="Search and jump" onClick={onOpenPalette}>
          <Search />
        </Button>
        <UserMenu />
      </div>
    </header>
  )
}
