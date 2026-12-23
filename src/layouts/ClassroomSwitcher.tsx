import { Check, ChevronDown, ChevronsUpDown, LayoutGrid, Plus, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ClassroomAvatar } from '@/components/ClassroomAvatar'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { CreateClassroomDialog } from '@/features/classrooms/components/CreateClassroomDialog'
import { JoinByCodeDialog } from '@/features/invites/components/JoinByCodeDialog'
import { ClassroomMenu } from '@/layouts/ClassroomMenu'
import { roleLabel } from '@/lib/roles'
import { cn } from '@/lib/utils'

type Mode = 'full' | 'rail' | 'phone'

type SwitcherProps = {
  classrooms: MyClassroom[]
  current: MyClassroom
  mode: Mode
}

/**
 * Picks a classroom; on a classroom page it keeps you on the same page. On phones it is
 * part of the classroom menu, which also holds members, settings and leave.
 */
export function ClassroomSwitcher({ classrooms, current, mode }: SwitcherProps) {
  const [open, setOpen] = useState(false)
  const [dialog, setDialog] = useState<'create' | 'join' | null>(null)

  const list = (
    <ClassroomList
      classrooms={classrooms}
      currentId={current.id}
      onPick={() => {
        setOpen(false)
      }}
      onCreate={() => {
        setOpen(false)
        setDialog('create')
      }}
      onJoin={() => {
        setOpen(false)
        setDialog('join')
      }}
    />
  )

  const dialogs = (
    <>
      <CreateClassroomDialog
        open={dialog === 'create'}
        onOpenChange={(o) => {
          setDialog(o ? 'create' : null)
        }}
      />
      <JoinByCodeDialog
        open={dialog === 'join'}
        onOpenChange={(o) => {
          setDialog(o ? 'join' : null)
        }}
      />
    </>
  )

  if (mode === 'phone') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setOpen(true)
          }}
          className="flex min-h-control min-w-0 items-center gap-1 rounded-full px-2 font-semibold transition-colors hover:bg-hover active:bg-pressed"
          aria-label={`${current.name}. Classroom menu`}
          aria-haspopup="dialog"
        >
          <span className="truncate">{current.name}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent>
            <ClassroomMenu
              classroom={current}
              onNavigate={() => {
                setOpen(false)
              }}
            >
              {list}
            </ClassroomMenu>
          </SheetContent>
        </Sheet>
        {dialogs}
      </>
    )
  }

  const trigger =
    mode === 'rail' ? (
      <button
        type="button"
        aria-label={`${current.name}. Switch classroom`}
        className="grid size-control place-items-center rounded-lg transition-colors hover:bg-hover active:bg-pressed"
      >
        <ClassroomAvatar id={current.id} name={current.name} />
      </button>
    ) : (
      <button
        type="button"
        className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-hover active:bg-pressed"
      >
        <ClassroomAvatar id={current.id} name={current.name} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{current.name}</span>
          <span className="block text-xs text-muted-foreground">{roleLabel[current.role]}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-faint" aria-hidden="true" />
      </button>
    )

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        {mode === 'rail' ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="right">{current.name}</TooltipContent>
          </Tooltip>
        ) : (
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        )}
        <PopoverContent
          side={mode === 'rail' ? 'right' : 'bottom'}
          align="start"
          className="w-72 p-2"
        >
          {list}
        </PopoverContent>
      </Popover>
      {dialogs}
    </>
  )
}

type ListProps = {
  classrooms: MyClassroom[]
  currentId: string
  onPick: () => void
  onCreate: () => void
  onJoin: () => void
}

function ClassroomList({ classrooms, currentId, onPick, onCreate, onJoin }: ListProps) {
  const { pathname } = useLocation()
  // /c/<id>/routine → /c/<other>/routine; settings (admin only) → the other's dashboard.
  const page = /^\/c\/[^/]+(\/[^/]+)?/.exec(pathname)?.[1] ?? ''
  const keepPage = page && page !== '/settings' ? page : ''

  return (
    <div className="space-y-1">
      <Link
        to="/"
        onClick={onPick}
        className="flex min-h-control items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold transition-colors hover:bg-hover active:bg-pressed"
      >
        <span className="grid size-8 place-items-center" aria-hidden="true">
          <LayoutGrid className="size-5 text-muted-foreground" />
        </span>
        All classrooms
      </Link>
      <ul className="space-y-1 border-t pt-1" aria-label="Your classrooms">
        {classrooms.map((c) => {
          const isCurrent = c.id === currentId
          return (
            <li key={c.id}>
              <Link
                to={`/c/${c.id}${keepPage}`}
                onClick={onPick}
                aria-current={isCurrent ? 'true' : undefined}
                className={cn(
                  'flex min-h-control items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-hover active:bg-pressed',
                  isCurrent && 'bg-selected',
                )}
              >
                <ClassroomAvatar id={c.id} name={c.name} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-pretty">{c.name}</span>
                  <span className="block text-xs text-muted-foreground">{roleLabel[c.role]}</span>
                </span>
                {isCurrent && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="flex gap-2 border-t pt-2">
        <Button variant="ghost" size="sm" className="flex-1" onClick={onCreate}>
          <Plus />
          Create
        </Button>
        <Button variant="ghost" size="sm" className="flex-1" onClick={onJoin}>
          <Ticket />
          Join
        </Button>
      </div>
    </div>
  )
}
