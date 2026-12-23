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
  src: string | null
  size?: keyof typeof SIZES
  className?: string
}

export function UserAvatar({ userId, name, src, size = 'md', className }: UserAvatarProps) {
  return (
    <Avatar className={cn(SIZES[size], className)}>
      {src && <AvatarImage src={src} alt="" referrerPolicy="no-referrer" loading="lazy" />}
      <AvatarFallback
        className="font-semibold text-foreground"
        style={{
          backgroundColor: `color-mix(in oklab, var(--course-${avatarTone(userId)}) 24%, var(--card))`,
        }}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
