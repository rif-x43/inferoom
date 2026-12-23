import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { modKey } from '@/lib/platform'

const SHORTCUTS = [
  [`${modKey} K`, 'Search and jump to a classroom, page or action'],
  [`${modKey} B`, 'Collapse or expand the sidebar'],
] as const

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <dl className="divide-y border-y">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={keys} className="flex min-h-12 items-center gap-4 py-2 text-sm">
              <dt>
                <kbd className="rounded-sm border px-2 py-1 font-sans text-xs">{keys}</kbd>
              </dt>
              <dd className="text-muted-foreground">{what}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}
