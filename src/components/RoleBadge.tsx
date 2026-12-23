import { isAdmin, roleLabel, type ClassroomRole } from '@/lib/roles'
import { cn } from '@/lib/utils'

/** Shown for moderators and up; members need no badge. */
export function RoleBadge({ role, className }: { role: ClassroomRole; className?: string }) {
  if (role === 'member') return null
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full border px-2 text-xs font-semibold',
        isAdmin(role) ? 'border-accent/40 text-accent' : 'text-muted-foreground',
        className,
      )}
    >
      {roleLabel[role]}
    </span>
  )
}
