import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { avatarTone, initials } from '@/lib/avatar'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: 'size-6 text-xs',
  md: 'size-8 text-xs',
  lg: 'size-10 text-sm',
  xl: 'size-16 text-xl',
} as const

type UserAvatarProps = {
  userId: string
  name: string
  /** null: no photo (initials). undefined: a photo whose URL is still loading. */
  src: string | null | undefined
  size?: keyof typeof SIZES
  className?: string
}

export function UserAvatar({ userId, name, src, size = 'md', className }: UserAvatarProps) {
  return (
    <Avatar className={cn(SIZES[size], className)}>
      {src && <AvatarImage src={src} alt="" referrerPolicy="no-referrer" loading="lazy" />}
      <AvatarFallback
        // A photo on its way (or loading from cache) gets a moment before initials show,
        // so a reload doesn't flash initials and then swap to the photo.
        delayMs={src === null ? undefined : 600}
        className="font-semibold text-foreground"
        style={{ backgroundColor: `var(--avatar-${avatarTone(userId)})` }}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
