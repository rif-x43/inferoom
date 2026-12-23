import { Loader2, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRegenerateInvite } from '@/features/invites/hooks/useInvites'
import { errorMessage } from '@/lib/errors'

const expiryOptions = [
  { value: 'never', label: 'Never' },
  { value: '1', label: 'In 1 day' },
  { value: '7', label: 'In 7 days' },
  { value: '30', label: 'In 30 days' },
] as const

const maxUseOptions = [
  { value: 'none', label: 'No limit' },
  { value: '10', label: '10 people' },
  { value: '50', label: '50 people' },
  { value: '100', label: '100 people' },
  { value: '200', label: '200 people' },
] as const

type RegenerateInviteDialogProps = {
  classroomId: string
  label: string
  icon?: ReactNode
  description?: string
}

export function RegenerateInviteDialog({
  classroomId,
  label,
  icon = <Plus />,
  description,
}: RegenerateInviteDialogProps) {
  const [open, setOpen] = useState(false)
  const [expiry, setExpiry] = useState<string>('never')
  const [maxUses, setMaxUses] = useState<string>('none')
  const regenerate = useRegenerateInvite(classroomId)

  function submit() {
    const days = Number(expiry)
    regenerate.mutate(
      {
        expiresAt:
          expiry === 'never' ? null : new Date(Date.now() + days * 86_400_000).toISOString(),
        maxUses: maxUses === 'none' ? null : Number(maxUses),
      },
      {
        onSuccess: () => {
          setOpen(false)
          toast.success('New invite ready')
        },
      },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) regenerate.reset()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" className="rounded-full">
          {icon}
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">{label}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="invite-expiry">Expires</Label>
            <Select value={expiry} onValueChange={setExpiry}>
              <SelectTrigger id="invite-expiry" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {expiryOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-max-uses">Who can use it</Label>
            <Select value={maxUses} onValueChange={setMaxUses}>
              <SelectTrigger id="invite-max-uses" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {maxUseOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {regenerate.isError && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(regenerate.error)}
          </p>
        )}

        <DialogFooter>
          <Button className="rounded-full" onClick={submit} disabled={regenerate.isPending}>
            {regenerate.isPending && <Loader2 className="animate-spin" />}
            Create invite
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
