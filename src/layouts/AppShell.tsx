import { lazy, Suspense, useEffect, useState } from 'react'
import { Outlet, useMatch } from 'react-router'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { useSaveForOffline } from '@/features/offline/hooks/useSaveForOffline'
import { BottomNav } from '@/layouts/BottomNav'
import { MobileTopBar } from '@/layouts/MobileTopBar'
import { ShortcutsDialog } from '@/layouts/ShortcutsDialog'
import {
  lastClassroomId,
  rememberClassroom,
  setShortcutsOpen,
  toggleSidebar,
  useShortcutsOpen,
} from '@/layouts/shellState'
import { Sidebar } from '@/layouts/Sidebar'
import { isTyping, useKeyShortcuts } from '@/lib/shortcuts'
import { cn } from '@/lib/utils'

// cmdk loads on first open, not with the app.
const CommandPalette = lazy(() => import('@/layouts/CommandPalette'))

export function AppShell() {
  const routeClassroomId = useMatch('/c/:classroomId/*')?.params.classroomId
  const { data: classrooms } = useMyClassrooms()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteLoaded, setPaletteLoaded] = useState(false)

  // Classroom chrome (switcher, tabs, bottom nav) only appears inside a classroom.
  const current = classrooms?.find((c) => c.id === routeClassroomId)
  // The palette still offers the last classroom's pages from the classroom list.
  const recent = current ?? classrooms?.find((c) => c.id === lastClassroomId())

  useSaveForOffline(classrooms, recent?.id)

  useEffect(() => {
    if (current) rememberClassroom(current.id)
  }, [current])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return
      const key = e.key.toLowerCase()
      if (key === 'k') {
        e.preventDefault()
        setPaletteLoaded(true)
        setPaletteOpen((o) => !o)
      } else if (key === 'b' && !isTyping(e.target)) {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const shortcutsOpen = useShortcutsOpen()
  useKeyShortcuts({
    '?': () => {
      setShortcutsOpen(true)
    },
  })

  const openPalette = () => {
    setPaletteLoaded(true)
    setPaletteOpen(true)
  }

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <Sidebar
        classrooms={classrooms}
        current={current}
        inClassroom={routeClassroomId !== undefined}
        onOpenPalette={openPalette}
      />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <MobileTopBar
          classrooms={classrooms}
          current={current}
          inClassroom={routeClassroomId !== undefined}
          onOpenPalette={openPalette}
        />
        <main
          id="main"
          tabIndex={-1}
          className={cn(
            'flex-1 pr-safe pl-safe outline-none md:pb-0',
            current ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]' : 'pb-safe',
          )}
        >
          <Outlet />
        </main>
        {current && <BottomNav classroom={current} />}
      </div>
      {paletteLoaded && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            classrooms={classrooms ?? []}
            current={recent}
          />
        </Suspense>
      )}
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  )
}
