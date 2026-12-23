import { avatarTone, classroomInitials } from '@/lib/avatar'
import { cn } from '@/lib/utils'

/** Rounded square, so a classroom never looks like a person. Brighter tones than avatars. */
export function ClassroomAvatar({
  id,
  name,
  className,
}: {
  id: string
  name: string
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-lg text-xs font-semibold text-(--classroom-ink)',
        className,
      )}
      style={{ backgroundColor: `var(--classroom-${avatarTone(id)})` }}
    >
      {classroomInitials(name)}
    </span>
  )
}
