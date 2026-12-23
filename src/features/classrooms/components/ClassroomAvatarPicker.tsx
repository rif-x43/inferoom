import { Check, ImageUp } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { ClassroomAvatar } from '@/components/ClassroomAvatar'
import { ClassroomIcon } from '@/components/ClassroomIcon'
import { CLASSROOM_ICONS, isClassroomIcon } from '@/components/classroomIcons'
import { Button } from '@/components/ui/button'
import type { ClassroomAvatarChoice, MyClassroom } from '@/features/classrooms/api/classrooms'
import { useSetClassroomAvatar } from '@/features/classrooms/hooks/useClassrooms'
import { AvatarCropDialog } from '@/features/profile/components/AvatarCropDialog'
import { avatarTone, classroomInitials } from '@/lib/avatar'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

const ICON_KEYS = Object.keys(CLASSROOM_ICONS).filter(isClassroomIcon)
const iconLabel = (key: string) => key.charAt(0).toUpperCase() + key.slice(1)

/** Admin settings: initials, one of the abstract icons, or an uploaded photo. */
export function ClassroomAvatarPicker({ classroom }: { classroom: MyClassroom }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [cropOpen, setCropOpen] = useState(false)
  const save = useSetClassroomAvatar(classroom)
  const tone = `var(--classroom-${avatarTone(classroom.id)})`
  // An unknown icon key shows initials, so it reads as "initials" here too.
  const selected = classroom.avatar_path
    ? 'photo'
    : isClassroomIcon(classroom.avatar_icon)
      ? classroom.avatar_icon
      : 'initials'

  function choose(choice: ClassroomAvatarChoice, done: string, onSuccess?: () => void) {
    save.mutate(choice, {
      onSuccess: () => {
        toast.success(done)
        onSuccess?.()
      },
      onError: (error) => toast.error(errorMessage(error)),
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <ClassroomAvatar classroom={classroom} className="size-16 rounded-2xl text-xl" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const picked = e.target.files?.[0]
              e.target.value = ''
              if (!picked) return
              setFile(picked)
              setCropOpen(true)
            }}
          />
          <Button
            variant="outline"
            disabled={save.isPending}
            onClick={() => input.current?.click()}
          >
            <ImageUp />
            {classroom.avatar_path ? 'Change photo' : 'Upload photo'}
          </Button>
          {classroom.avatar_path && (
            <Button
              variant="ghost"
              disabled={save.isPending}
              onClick={() => {
                choose({ kind: 'initials' }, 'Photo removed')
              }}
            >
              Remove photo
            </Button>
          )}
        </div>
      </div>

      <div role="group" aria-label="Classroom icon" className="flex flex-wrap gap-3">
        <IconOption
          label="Initials"
          checked={selected === 'initials'}
          disabled={save.isPending}
          tone={tone}
          onSelect={() => {
            choose({ kind: 'initials' }, 'Showing initials')
          }}
        >
          <span className="text-sm font-semibold">{classroomInitials(classroom.name)}</span>
        </IconOption>
        {ICON_KEYS.map((key) => (
          <IconOption
            key={key}
            label={iconLabel(key)}
            checked={selected === key}
            disabled={save.isPending}
            tone={tone}
            onSelect={() => {
              choose({ kind: 'icon', icon: key }, 'Icon updated')
            }}
          >
            <ClassroomIcon icon={key} className="size-6" />
          </IconOption>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        A photo shows instead of the icon. Everyone in the classroom sees it.
      </p>

      <AvatarCropDialog
        file={file}
        open={cropOpen}
        onOpenChange={setCropOpen}
        saving={save.isPending}
        shape="square"
        title="Crop the classroom photo"
        onSave={(blob) => {
          choose({ kind: 'photo', file: blob }, 'Photo updated', () => {
            setCropOpen(false)
          })
        }}
      />
    </div>
  )
}

function IconOption({
  label,
  checked,
  disabled,
  tone,
  onSelect,
  children,
}: {
  label: string
  checked: boolean
  disabled: boolean
  tone: string
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        if (!checked) onSelect()
      }}
      className={cn(
        'relative grid size-12 shrink-0 place-items-center rounded-lg text-(--classroom-ink) transition-shadow disabled:opacity-60',
        checked
          ? 'ring-2 ring-accent ring-offset-2 ring-offset-background'
          : 'hover:ring-2 hover:ring-border-strong hover:ring-offset-2 hover:ring-offset-background',
      )}
      style={{ backgroundColor: tone }}
    >
      {children}
      {checked && (
        <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-accent text-accent-foreground">
          <Check className="size-3" strokeWidth={3} aria-hidden="true" />
        </span>
      )}
    </button>
  )
}
