import { Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

type ConfirmDeleteButtonProps = {
  label: string
  /** Only the bin; the label is for screen readers. */
  iconOnly?: boolean
  title: string
  description: string
  pending: boolean
  /** Resolve to close the dialog; reject to keep it open (the caller shows the error). */
  onConfirm: () => Promise<unknown>
}

export function ConfirmDeleteButton({
  label,
  iconOnly = false,
  title,
  description,
  pending,
  onConfirm,
}: ConfirmDeleteButtonProps) {
  const [open, setOpen] = useState(false)
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size={iconOnly ? 'icon' : 'default'}
          className="rounded-full text-destructive"
          aria-label={label}
        >
          <Trash2 />
          {!iconOnly && label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
          <Button
            className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={pending}
            onClick={() => {
              onConfirm().then(
                () => {
                  setOpen(false)
                },
                () => undefined,
              )
            }}
          >
            {pending && <Loader2 className="animate-spin" />}
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
