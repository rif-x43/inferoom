import { PanelLeftClose, PanelLeftOpen, Plus, Search, Ticket } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { JoinByCodeDialog } from '@/features/invites/components/JoinByCodeDialog'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { ClassroomSwitcher } from '@/layouts/ClassroomSwitcher'
import { NavItem } from '@/layouts/NavItem'
import { classroomItems, homeItem } from '@/layouts/navigation'
import { toggleSidebar, useSidebarCollapsed } from '@/layouts/shellState'
import { UserMenu } from '@/layouts/UserMenu'
import { modKey } from '@/lib/platform'
import { cn } from '@/lib/utils'

type SidebarProps = {
  classrooms: MyClassroom[] | undefined
  /** The classroom on screen, or the last one visited when on Home. */
  current: MyClassroom | undefined
  onOpenPalette: () => void
}

export function Sidebar({ classrooms, current, onOpenPalette }: SidebarProps) {
  const isWide = useMediaQuery('(min-width: 68.75rem)')
  const collapsed = useSidebarCollapsed()
  const rail = !isWide || collapsed

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r bg-card transition-[width] duration-200 ease-standard md:flex',
        rail ? 'w-16 items-center' : 'w-70',
      )}
    >
      <div className={cn('flex items-center pt-5 pb-4', rail ? 'flex-col gap-2' : 'px-5')}>
        <Link to="/" aria-label="Inferoom, today" className="rounded-md">
          {rail ? (
            <Logo variant="mark" decorative className="size-7" />
          ) : (
            <Logo variant="lockup" decorative className="h-7" />
          )}
        </Link>
        {isWide && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className={cn('text-muted-foreground', !rail && 'ml-auto')}
                onClick={toggleSidebar}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-keyshortcuts="Control+B Meta+B"
              >
                {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? 'Expand' : 'Collapse'} ({modKey} B)
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      <nav
        aria-label="Main"
        className={cn(
          'flex flex-1 flex-col gap-1 overflow-y-auto pb-4',
          rail ? 'items-center' : 'px-3',
        )}
      >
        <NavItem {...homeItem} rail={rail} />

        <div className={cn('my-3 border-t', rail ? 'w-8' : 'mx-2')} />

        {classrooms === undefined && (
          <Skeleton className={cn('h-12 rounded-lg', rail ? 'w-10' : 'mx-1')} />
        )}
        {current && classrooms && (
          <>
            <ClassroomSwitcher
              classrooms={classrooms}
              current={current}
              mode={rail ? 'rail' : 'full'}
            />
            <div className="mt-1 flex flex-col gap-1">
              {classroomItems(current).map((item) => (
                <NavItem key={item.to} {...item} rail={rail} />
              ))}
            </div>
          </>
        )}
        {classrooms?.length === 0 && !rail && (
          <div className="flex flex-col gap-2 px-1">
            <p className="px-2 text-sm text-muted-foreground">No classrooms yet.</p>
            <CreateClassroomDialog
              trigger={
                <Button variant="secondary" size="sm">
                  <Plus />
                  Create a classroom
                </Button>
              }
            />
            <JoinByCodeDialog
              trigger={
                <Button variant="ghost" size="sm">
                  <Ticket />
                  Join with a code
                </Button>
              }
            />
          </div>
        )}
      </nav>

      <div className={cn('flex flex-col gap-1 border-t py-3', rail ? 'items-center' : 'px-3')}>
        <SearchButton rail={rail} onClick={onOpenPalette} />
        <UserMenu showName={!rail} />
      </div>
    </aside>
  )
}

function SearchButton({ rail, onClick }: { rail: boolean; onClick: () => void }) {
  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-label={rail ? 'Search and jump' : undefined}
      aria-keyshortcuts="Control+K Meta+K"
      className={cn(
        'flex min-h-control items-center gap-3 rounded-full text-sm text-muted-foreground transition-colors hover:bg-hover hover:text-foreground active:bg-pressed',
        rail ? 'w-control justify-center' : 'px-3',
      )}
    >
      <Search className="size-5 shrink-0" aria-hidden="true" />
      {!rail && (
        <>
          <span className="flex-1 text-left">Search and jump</span>
          <kbd className="rounded-sm border px-1 font-sans text-xs text-faint">{modKey} K</kbd>
        </>
      )}
    </button>
  )
  if (!rail) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">Search and jump ({modKey} K)</TooltipContent>
    </Tooltip>
  )
}
