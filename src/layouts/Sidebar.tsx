import { Search } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { ClassroomSwitcher } from '@/layouts/ClassroomSwitcher'
import { NavItem } from '@/layouts/NavItem'
import { classroomItems, classroomsItem } from '@/layouts/navigation'
import { railCell, railLabel, railRow } from '@/layouts/rail'
import { RailTooltip } from '@/layouts/RailTooltip'
import { toggleSidebar, useSidebarCollapsed } from '@/layouts/shellState'
import { UserMenu } from '@/layouts/UserMenu'
import { modKey } from '@/lib/platform'
import { cn } from '@/lib/utils'

type SidebarProps = {
  classrooms: MyClassroom[] | undefined
  /** The classroom on screen; none on the classroom list or the profile page. */
  current: MyClassroom | undefined
  /** On a /c/:id route, even before the classroom list has loaded. */
  inClassroom: boolean
  onOpenPalette: () => void
}

// The lockup clipped to its mark in the rail, so the logo grows into the wordmark
// instead of swapping assets.
const logoBox =
  'flex h-control shrink-0 items-center overflow-hidden rounded-full pl-logo-pad transition-[width,background-color] duration-200 ease-standard hover:bg-hover active:bg-pressed'

export function Sidebar({ classrooms, current, inClassroom, onOpenPalette }: SidebarProps) {
  const isWide = useMediaQuery('(min-width: 68.75rem)')
  const collapsed = useSidebarCollapsed()
  const rail = !isWide || collapsed
  const logo = <Logo variant="lockup" decorative data-theme-origin className="h-7" />

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r bg-card transition-[width] duration-200 ease-standard md:flex',
        rail ? 'w-16' : 'w-70',
      )}
    >
      <div className="px-rail-pad pt-5 pb-4">
        {isWide ? (
          // The logo is the sidebar toggle on wide screens.
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-keyshortcuts="Control+B Meta+B"
                className={cn(logoBox, rail ? 'w-control' : 'w-lockup')}
              >
                {logo}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? 'Expand' : 'Collapse'} sidebar ({modKey} B)
            </TooltipContent>
          </Tooltip>
        ) : (
          // Between 768 and 1100 px the sidebar is always a rail, so the logo goes home.
          <Link to="/" aria-label="Inferoom, your classrooms" className={cn(logoBox, 'w-control')}>
            {logo}
          </Link>
        )}
      </div>

      <nav
        aria-label="Main"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-rail-pad pb-4"
      >
        <NavItem {...classroomsItem} rail={rail} />

        {inClassroom && (
          <>
            <div className="mx-2 my-3 border-t" />
            {current && classrooms ? (
              <>
                <ClassroomSwitcher
                  classrooms={classrooms}
                  current={current}
                  mode="sidebar"
                  rail={rail}
                />
                <div className="mt-1 flex flex-col gap-1">
                  {classroomItems(current).map((item) => (
                    <NavItem key={item.to} {...item} rail={rail} />
                  ))}
                </div>
              </>
            ) : (
              classrooms === undefined && <Skeleton className="h-control w-full rounded-full" />
            )}
          </>
        )}
      </nav>

      <div className="flex flex-col gap-1 border-t px-rail-pad py-3">
        <SearchButton rail={rail} onClick={onOpenPalette} />
        <UserMenu rail={rail} />
      </div>
    </aside>
  )
}

function SearchButton({ rail, onClick }: { rail: boolean; onClick: () => void }) {
  return (
    <RailTooltip rail={rail} label={`Search and jump (${modKey} K)`}>
      <button
        type="button"
        onClick={onClick}
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          railRow,
          'text-muted-foreground hover:bg-hover hover:text-foreground active:bg-pressed',
        )}
      >
        <span className={railCell}>
          <Search className="size-5" aria-hidden="true" />
        </span>
        <span className={railLabel(rail, 'flex items-center gap-3')}>
          <span className="flex-1">Search and jump</span>
          <kbd className="rounded-sm border px-1 font-sans text-xs text-faint" aria-hidden="true">
            {modKey} K
          </kbd>
        </span>
      </button>
    </RailTooltip>
  )
}
