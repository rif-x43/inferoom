import { useId } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { modKey } from '@/lib/platform'

type Shortcut = { keys: string[]; what: string }

const GROUPS: { title: string; shortcuts: Shortcut[] }[] = [
  {
    title: 'Anywhere',
    shortcuts: [
      { keys: [modKey, 'K'], what: 'Search and jump to a classroom, page or action' },
      { keys: [modKey, 'B'], what: 'Collapse or expand the sidebar' },
      { keys: ['?'], what: 'Show these shortcuts' },
    ],
  },
  {
    title: 'Routine and calendar',
    shortcuts: [
      { keys: ['T'], what: 'Go to today' },
      { keys: ['←', '→'], what: 'Previous or next day, week or month' },
      { keys: ['D'], what: 'Day view (routine)' },
      { keys: ['W'], what: 'Week view (routine)' },
    ],
  },
]

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const id = useId()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {GROUPS.map((group, i) => (
            <section key={group.title} aria-labelledby={`${id}-${String(i)}`} className="space-y-2">
              <h3 id={`${id}-${String(i)}`} className="text-sm font-semibold text-muted-foreground">
                {group.title}
              </h3>
              <dl className="divide-y border-y">
                {group.shortcuts.map(({ keys, what }) => (
                  <div key={what} className="flex min-h-12 items-center gap-4 py-2 text-sm">
                    <dt className="flex w-20 shrink-0 gap-1">
                      {keys.map((k) => (
                        <kbd
                          key={k}
                          className="min-w-7 rounded-sm border px-2 py-1 text-center font-sans text-xs"
                        >
                          {k}
                        </kbd>
                      ))}
                    </dt>
                    <dd className="text-muted-foreground">{what}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
