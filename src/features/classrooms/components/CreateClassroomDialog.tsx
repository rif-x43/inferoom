import { Loader2 } from 'lucide-react'
import { useState, type ReactNode, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateClassroom } from '@/features/classrooms/hooks/useClassrooms'
import { errorMessage } from '@/lib/errors'

const NAME_MAX = 80
const DESCRIPTION_MAX = 500

type DialogProps = {
  /** Opens the dialog itself; leave out and pass open/onOpenChange to control it. */
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function CreateClassroomDialog({ trigger, open: openProp, onOpenChange }: DialogProps) {
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const navigate = useNavigate()
  const create = useCreateClassroom()

  const trimmedName = name.trim()
  const nameTooShort = trimmedName.length > 0 && trimmedName.length < 2

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (trimmedName.length < 2) return
    create.mutate(
      { name: trimmedName, description: description.trim() || null },
      {
        onSuccess: (id) => {
          setOpen(false)
          setName('')
          setDescription('')
          toast.success('Classroom created. Share the invite link to bring your class in.')
          void navigate(`/c/${id}/settings`)
        },
      },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) create.reset()
      }}
    >
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="rounded-2xl sm:max-w-md">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle className="text-xl">Create a classroom</DialogTitle>
            <DialogDescription>
              You'll be its admin. You can invite your class right after.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="classroom-name">Name</Label>
            <Input
              id="classroom-name"
              placeholder="CSE 54 · Section A"
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => {
                setName(e.target.value)
              }}
              aria-invalid={nameTooShort}
              autoFocus
              required
            />
            {nameTooShort && <p className="text-sm text-destructive">Use at least 2 characters.</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="classroom-description">
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <textarea
              id="classroom-description"
              rows={3}
              maxLength={DESCRIPTION_MAX}
              placeholder="Spring 2027, AUST CSE"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
              }}
              className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {create.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(create.error)}
            </p>
          )}

          <DialogFooter>
            <Button
              type="submit"
              className="rounded-full"
              disabled={create.isPending || trimmedName.length < 2}
            >
              {create.isPending && <Loader2 className="animate-spin" />}
              Create classroom
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
