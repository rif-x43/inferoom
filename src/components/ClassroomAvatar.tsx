import { useState } from 'react'
import { ClassroomIcon } from '@/components/ClassroomIcon'
import { isClassroomIcon } from '@/components/classroomIcons'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { useClassroomAvatarUrls } from '@/features/classrooms/hooks/useClassrooms'
import { avatarTone, classroomInitials } from '@/lib/avatar'
import { cn } from '@/lib/utils'

type ClassroomAvatarProps = {
  classroom: Pick<MyClassroom, 'id' | 'name' | 'avatar_icon' | 'avatar_path'>
  className?: string
}

/**
 * Rounded square, so a classroom never looks like a person. An uploaded photo, else the
 * chosen pattern, else initials, on a bright tone from the classroom id.
 */
export function ClassroomAvatar({ classroom, className }: ClassroomAvatarProps) {
  const urls = useClassroomAvatarUrls()
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)
  const path = classroom.avatar_path
  const src = path ? urls.data?.[path] : undefined
  // While a photo is on its way the tile stays empty, never initials that then swap to
  // the photo. The fallback shows when there's no photo or it can't load.
  const showFallback =
    !path ||
    urls.isError ||
    (urls.isSuccess && !src) ||
    (!src && urls.fetchStatus === 'paused') ||
    (src !== undefined && brokenSrc === src)

  // The bright tone sits behind the fallback only. Behind a photo it would show as a coloured
  // fringe at the rounded corners, so a photo waits on a neutral tile and then covers it.
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg text-xs font-semibold text-(--classroom-ink)',
        !showFallback && !src && 'bg-muted',
        className,
      )}
      style={
        showFallback
          ? { backgroundColor: `var(--classroom-${avatarTone(classroom.id)})` }
          : undefined
      }
    >
      {showFallback ? (
        isClassroomIcon(classroom.avatar_icon) ? (
          <ClassroomIcon icon={classroom.avatar_icon} className="absolute inset-0 size-full" />
        ) : (
          classroomInitials(classroom.name)
        )
      ) : (
        src && (
          <img
            src={src}
            alt=""
            decoding="async"
            onError={() => {
              setBrokenSrc(src)
            }}
            className="absolute inset-0 size-full object-cover"
          />
        )
      )}
    </span>
  )
}
