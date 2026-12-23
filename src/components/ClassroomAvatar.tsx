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
  const src = classroom.avatar_path ? urls.data?.[classroom.avatar_path] : undefined

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg text-xs font-semibold text-(--classroom-ink)',
        className,
      )}
      style={{ backgroundColor: `var(--classroom-${avatarTone(classroom.id)})` }}
    >
      {isClassroomIcon(classroom.avatar_icon) ? (
        <ClassroomIcon icon={classroom.avatar_icon} className="absolute inset-0 size-full" />
      ) : (
        classroomInitials(classroom.name)
      )}
      {src && <Photo key={src} src={src} />}
    </span>
  )
}

/** Covers the tile once loaded; on error the icon or initials underneath stay. */
function Photo({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => {
        setFailed(true)
      }}
      className="absolute inset-0 size-full object-cover"
    />
  )
}
