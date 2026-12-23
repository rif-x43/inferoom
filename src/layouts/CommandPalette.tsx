import { Command } from 'cmdk'
import { LayoutGrid, Monitor, Moon, Plus, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ClassroomAvatar } from '@/components/ClassroomAvatar'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { classroomItems } from '@/layouts/navigation'
import { canModerate, roleLabel } from '@/lib/roles'
import { useTheme } from '@/lib/theme'

type PaletteProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  classrooms: MyClassroom[]
  current: MyClassroom | undefined
}

const itemClass =
  'flex min-h-control cursor-pointer items-center gap-3 rounded-md px-3 text-sm data-[selected=true]:bg-hover [&>svg]:size-4 [&>svg]:text-muted-foreground'
const groupClass =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-faint'

export default function CommandPalette({ open, onOpenChange, classrooms, current }: PaletteProps) {
  const navigate = useNavigate()
  const theme = useTheme()

  const run = (action: () => void) => () => {
    onOpenChange(false)
    action()
  }
  const go = (to: string) => run(() => void navigate(to))

  const item = (value: string, onSelect: () => void, children: ReactNode, keywords?: string[]) => (
    <Command.Item value={value} keywords={keywords} onSelect={onSelect} className={itemClass}>
      {children}
    </Command.Item>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[20%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Search and jump</DialogTitle>
        <Command label="Search and jump" loop>
          <Command.Input
            placeholder="Jump to a classroom or page"
            className="h-12 w-full border-b bg-transparent px-4 text-base outline-none placeholder:text-faint"
          />
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="px-3 py-6 text-sm text-muted-foreground">
              Nothing matches.
            </Command.Empty>
            <Command.Group heading="Go to" className={groupClass}>
              {item(
                'Classrooms',
                go('/'),
                <>
                  <LayoutGrid />
                  Classrooms
                </>,
                ['home', 'all', 'list'],
              )}
              {current &&
                classroomItems(current).map((n) =>
                  item(
                    `${n.label} ${current.name}`,
                    go(n.to),
                    <>
                      <n.icon />
                      {n.label}
                      <span className="ml-auto text-xs text-faint">{current.name}</span>
                    </>,
                  ),
                )}
            </Command.Group>
            {classrooms.length > 0 && (
              <Command.Group heading="Classrooms" className={groupClass}>
                {classrooms.map((c) =>
                  item(
                    `classroom ${c.name}`,
                    go(`/c/${c.id}`),
                    <>
                      <ClassroomAvatar id={c.id} name={c.name} className="size-6 rounded-md" />
                      {c.name}
                      <span className="ml-auto text-xs text-faint">{roleLabel[c.role]}</span>
                    </>,
                  ),
                )}
              </Command.Group>
            )}
            {current && canModerate(current.role) && (
              <Command.Group heading="Create" className={groupClass}>
                {item(
                  'New event',
                  go(`/c/${current.id}/calendar?new=event`),
                  <>
                    <Plus />
                    New event
                    <span className="ml-auto text-xs text-faint">{current.name}</span>
                  </>,
                  ['exam', 'deadline', 'holiday', 'add'],
                )}
              </Command.Group>
            )}
            <Command.Group heading="Theme" className={groupClass}>
              {item(
                'Theme system',
                run(() => {
                  theme.setPreference('system')
                }),
                <>
                  <Monitor />
                  Use system theme
                </>,
              )}
              {item(
                'Theme light',
                run(() => {
                  theme.setPreference('light')
                }),
                <>
                  <Sun />
                  Light theme
                </>,
              )}
              {item(
                'Theme dark',
                run(() => {
                  theme.setPreference('dark')
                }),
                <>
                  <Moon />
                  Dark theme
                </>,
              )}
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
