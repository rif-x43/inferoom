import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { JoinCodeForm } from '@/features/invites/components/JoinCodeForm'

type DialogProps = {
  /** Opens the dialog itself; leave out and pass open/onOpenChange to control it. */
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function JoinByCodeDialog({ trigger, open: openProp, onOpenChange }: DialogProps) {
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }
  const navigate = useNavigate()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="rounded-2xl sm:max-w-sm">
        {/* Remounts on each open, so a failed attempt doesn't linger. */}
        {open && (
          <JoinCodeForm
            autoFocus
            onJoined={(classroomId) => {
              setOpen(false)
              void navigate(`/c/${classroomId}`)
            }}
            header={
              <DialogHeader>
                <DialogTitle className="text-xl">Join with a code</DialogTitle>
                <DialogDescription>
                  Ask your CR for the 8-character classroom code.
                </DialogDescription>
              </DialogHeader>
            }
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
