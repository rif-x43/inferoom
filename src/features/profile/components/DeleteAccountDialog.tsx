import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useMyClassrooms } from '@/features/classrooms/hooks/useClassrooms'
import { DELETE_CONFIRM, deleteAccount } from '@/features/profile/api/account'
import { errorMessage } from '@/lib/errors'
import { supabase } from '@/lib/supabase'

/** Type-to-confirm account deletion. Creator roles pass on; solo classrooms go with you. */
export function DeleteAccountDialog() {
  const [open, setOpen] = useState(false)
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="rounded-full text-destructive">
          <Trash2 />
          Delete account
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-2xl">
        {/* Mounted only while open, so the typed word resets each time. */}
        {open && <DeleteAccountBody />}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function DeleteAccountBody() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [typed, setTyped] = useState('')
  const classrooms = useMyClassrooms()
  const solo = (classrooms.data ?? []).filter((c) => c.member_count === 1)

  const remove = useMutation({
    mutationFn: deleteAccount,
    onSuccess: async () => {
      // The session's user no longer exists; drop it locally without calling the server.
      await supabase.auth.signOut({ scope: 'local' })
      queryClient.clear()
      toast.success('Your account was deleted')
      void navigate('/login', { replace: true })
    },
  })

  const canDelete = typed.trim() === DELETE_CONFIRM

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete your account?</AlertDialogTitle>
        <AlertDialogDescription>
          This permanently removes your profile, photo, student ID and classroom memberships. It
          can't be undone. Things you posted stay, without your name.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="space-y-4">
        {solo.length > 0 && (
          <p className="text-sm">
            You're the only member of {solo.map((c) => c.name).join(', ')}.{' '}
            {solo.length === 1 ? 'It' : 'They'} will be deleted too.
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="delete-confirm">Type {DELETE_CONFIRM} to confirm</Label>
          <Input
            id="delete-confirm"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value)
            }}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </div>
      </div>

      {remove.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(remove.error)}
        </p>
      )}

      <AlertDialogFooter>
        <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
        <Button
          className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
          disabled={!canDelete || remove.isPending}
          onClick={() => {
            remove.mutate()
          }}
        >
          {remove.isPending && <Loader2 className="animate-spin" />}
          Delete forever
        </Button>
      </AlertDialogFooter>
    </>
  )
}
