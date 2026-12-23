import { lazy, Suspense, useEffect, useState } from 'react'
import { Outlet, useMatch } from 'react-router'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { BottomNav } from '@/layouts/BottomNav'
import { MobileTopBar } from '@/layouts/MobileTopBar'
import { lastClassroomId, rememberClassroom, toggleSidebar } from '@/layouts/shellState'
import { Sidebar } from '@/layouts/Sidebar'

// cmdk loads on first open, not with the app.
const CommandPalette = lazy(() => import('@/layouts/CommandPalette'))

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

export function AppShell() {
  const routeClassroomId = useMatch('/c/:classroomId/*')?.params.classroomId
  const { data: classrooms } = useMyClassrooms()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteLoaded, setPaletteLoaded] = useState(false)

  const onRoute = classrooms?.find((c) => c.id === routeClassroomId)
  // On Home, Routine and Calendar point at the classroom you used last.
  const current = onRoute ?? classrooms?.find((c) => c.id === lastClassroomId()) ?? classrooms?.[0]

  useEffect(() => {
    if (onRoute) rememberClassroom(onRoute.id)
  }, [onRoute])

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

  const openPalette = () => {
    setPaletteLoaded(true)
    setPaletteOpen(true)
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar classrooms={classrooms} current={current} onOpenPalette={openPalette} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <MobileTopBar classrooms={classrooms} current={current} onOpenPalette={openPalette} />
        <main className="flex-1 pr-safe pb-[calc(4.5rem+env(safe-area-inset-bottom))] pl-safe md:pb-0">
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
            current={current}
          />
        </Suspense>
      )}
    </div>
  )
}
