import { Outlet, useMatch } from 'react-router'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { BottomNav } from '@/layouts/BottomNav'
import { MobileTopBar } from '@/layouts/MobileTopBar'
import { Sidebar } from '@/layouts/Sidebar'
import { cn } from '@/lib/utils'

export function AppShell() {
  const match = useMatch('/c/:classroomId/*')
  const classroomId = match?.params.classroomId
  const { data: classrooms } = useMyClassrooms()
  const classroom = classrooms?.find((c) => c.id === classroomId)

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      <Sidebar classroomId={classroomId} />
      <div className="flex min-h-dvh min-w-0 flex-col">
        <MobileTopBar title={classroom?.name} />
        <main
          className={cn(
            'flex-1 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]',
            classroom && 'pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0',
          )}
        >
          <Outlet />
        </main>
        {classroom && <BottomNav classroomId={classroom.id} />}
      </div>
    </div>
  )
}
