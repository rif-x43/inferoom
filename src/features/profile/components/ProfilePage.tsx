import { Loader2 } from 'lucide-react'
import { useRef, useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { DeleteAccountDialog } from '@/features/profile/components/DeleteAccountDialog'
import { ErrorState } from '@/components/states/ErrorState'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/features/auth/hooks/useAuth'
import type { Profile } from '@/features/profile/api/profile'
import { AvatarCropDialog } from '@/features/profile/components/AvatarCropDialog'
import { avatarSrc, useAvatarUrls } from '@/features/profile/hooks/useAvatarUrls'
import {
  useMyProfile,
  useRemoveAvatar,
  useSetStudentId,
  useStudentId,
  useUpdateProfile,
  useUploadAvatar,
} from '@/features/profile/hooks/useMyProfile'
import { errorMessage } from '@/lib/errors'

const BIO_MAX = 80

export function ProfilePage() {
  const user = useUser()
  const profile = useMyProfile()
  const studentId = useStudentId(user.id)

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 px-page py-6 md:py-8">
      <PageHeader title="Profile" context="What classmates see when they tap your name." />
      {profile.isPending || studentId.isPending ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading profile">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-control w-full" />
          <Skeleton className="h-control w-full" />
        </div>
      ) : profile.isLoadingError || studentId.isLoadingError ? (
        <ErrorState
          message={errorMessage(profile.error ?? studentId.error)}
          onRetry={() => {
            void profile.refetch()
            void studentId.refetch()
          }}
        />
      ) : (
        <ProfileForm profile={profile.data} studentId={studentId.data} email={user.email ?? null} />
      )}
    </div>
  )
}

function ProfileForm({
  profile,
  studentId,
  email,
}: {
  profile: Profile
  studentId: string | null
  email: string | null
}) {
  const [name, setName] = useState(profile.full_name)
  const [bio, setBio] = useState(profile.bio ?? '')
  const [sid, setSid] = useState(studentId ?? '')
  const update = useUpdateProfile()
  const saveSid = useSetStudentId()
  const saving = update.isPending || saveSid.isPending

  const changed =
    name.trim() !== profile.full_name ||
    (bio.trim() || null) !== profile.bio ||
    (sid.trim() || null) !== studentId
  const valid = name.trim().length > 0

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || !changed) return
    try {
      await Promise.all([
        update.mutateAsync({ full_name: name.trim(), bio: bio.trim() || null }),
        (sid.trim() || null) !== studentId ? saveSid.mutateAsync(sid.trim() || null) : null,
      ])
      toast.success('Profile saved')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="space-y-10">
      <AvatarSection profile={profile} />

      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="profile-name">Display name</Label>
          <Input
            id="profile-name"
            value={name}
            maxLength={80}
            autoComplete="name"
            onChange={(e) => {
              setName(e.target.value)
            }}
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="profile-bio">
              Bio <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <span className="text-xs text-faint tabular-nums">
              {bio.length}/{BIO_MAX}
            </span>
          </div>
          <Input
            id="profile-bio"
            value={bio}
            maxLength={BIO_MAX}
            placeholder="CR of section A · ask me about lab reports"
            onChange={(e) => {
              setBio(e.target.value)
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="profile-sid">
            Student ID <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="profile-sid"
            value={sid}
            maxLength={32}
            inputMode="numeric"
            placeholder="22-01-04-054"
            onChange={(e) => {
              setSid(e.target.value)
            }}
          />
          <p className="text-xs text-muted-foreground">
            Only admins and moderators of your classrooms can see this, for attendance and forms.
          </p>
        </div>

        <Button type="submit" disabled={!valid || !changed || saving}>
          {saving && <Loader2 className="animate-spin" />}
          Save profile
        </Button>
      </form>

      <section>
        <SectionHeader title="Account" />
        <dl className="mt-1 divide-y border-y text-sm">
          <div className="flex min-h-row items-center justify-between gap-4 py-3">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="min-w-0 text-right break-all">{email ?? 'Not set'}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          Only you see your email. Classmates see your name, photo and bio.
        </p>
        <div className="mt-6">
          <DeleteAccountDialog />
        </div>
      </section>
    </div>
  )
}

function AvatarSection({ profile }: { profile: Profile }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [open, setOpen] = useState(false)
  const urls = useAvatarUrls([profile.avatar_path])
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()

  return (
    <section className="flex items-center gap-5">
      <UserAvatar
        userId={profile.id}
        name={profile.full_name}
        src={avatarSrc(profile, urls.data)}
        size="xl"
      />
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
            setOpen(true)
          }}
        />
        <Button variant="outline" onClick={() => input.current?.click()}>
          {profile.avatar_path ? 'Change photo' : 'Upload photo'}
        </Button>
        {profile.avatar_path && (
          <Button
            variant="ghost"
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate(undefined, {
                onSuccess: () => toast.success('Photo removed'),
                onError: (error) => toast.error(errorMessage(error)),
              })
            }}
          >
            Remove
          </Button>
        )}
      </div>
      <AvatarCropDialog
        file={file}
        open={open}
        onOpenChange={setOpen}
        saving={upload.isPending}
        onSave={(blob) => {
          upload.mutate(blob, {
            onSuccess: () => {
              toast.success('Photo updated')
              setOpen(false)
            },
            onError: (error) => toast.error(errorMessage(error)),
          })
        }}
      />
    </section>
  )
}
