import { roleLabel, type ClassroomRole } from '@/lib/roles'
import { cn } from '@/lib/utils'

/** Shown for admins and moderators only; members need no badge. */
export function RoleBadge({ role, className }: { role: ClassroomRole; className?: string }) {
  if (role === 'member') return null
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full border px-2 text-xs font-semibold',
        role === 'admin' ? 'border-accent/40 text-accent' : 'text-muted-foreground',
        className,
      )}
    >
      {roleLabel[role]}
    </span>
  )
}
