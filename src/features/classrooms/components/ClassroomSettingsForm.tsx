import { Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { useUpdateClassroom } from '@/features/classrooms/hooks/useClassrooms'
import { errorMessage } from '@/lib/errors'

export function ClassroomSettingsForm({ classroom }: { classroom: MyClassroom }) {
  const [name, setName] = useState(classroom.name)
  const [description, setDescription] = useState(classroom.description ?? '')
  const update = useUpdateClassroom(classroom.id)

  const trimmedName = name.trim()
  const dirty =
    trimmedName !== classroom.name || description.trim() !== (classroom.description ?? '')

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (trimmedName.length < 2) return
    update.mutate(
      { name: trimmedName, description: description.trim() || null },
      {
        onSuccess: () => toast.success('Saved'),
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-3xl border bg-card p-5 sm:p-6">
      <div className="space-y-2">
        <Label htmlFor="settings-name">Name</Label>
        <Input
          id="settings-name"
          value={name}
          maxLength={80}
          onChange={(e) => {
            setName(e.target.value)
          }}
          aria-invalid={trimmedName.length < 2}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="settings-description">Description</Label>
        <textarea
          id="settings-description"
          rows={3}
          maxLength={500}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
          }}
          className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
      </div>
      <Button
        type="submit"
        className="rounded-full"
        disabled={!dirty || update.isPending || trimmedName.length < 2}
      >
        {update.isPending && <Loader2 className="animate-spin" />}
        Save changes
      </Button>
    </form>
  )
}
