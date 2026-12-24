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
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { useDeleteClassroom } from '@/features/classrooms/hooks/useClassrooms'
import { errorMessage } from '@/lib/errors'

export function DeleteClassroomDialog({ classroom }: { classroom: MyClassroom }) {
  const [typed, setTyped] = useState('')
  const navigate = useNavigate()
  const remove = useDeleteClassroom()
  const matches = typed.trim() === classroom.name

  return (
    <AlertDialog
      onOpenChange={() => {
        setTyped('')
      }}
    >
      <AlertDialogTrigger asChild>
        {/* The whole bordered box is the button. */}
        <Button
          variant="ghost"
          className="h-auto w-full justify-start rounded-2xl border border-destructive/30 px-4 py-4 text-destructive hover:bg-destructive/10 active:bg-destructive/15"
        >
          <Trash2 />
          Delete classroom
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {classroom.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the classroom and everything in it for all {classroom.member_count}{' '}
            members. It can't be undone. Type the classroom name to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value)
          }}
          placeholder={classroom.name}
          aria-label="Classroom name"
          autoComplete="off"
        />
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
          <Button
            className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={!matches || remove.isPending}
            onClick={() => {
              remove.mutate(classroom.id, {
                onSuccess: () => {
                  toast.success(`${classroom.name} was deleted`)
                  void navigate('/', { replace: true })
                },
                onError: (error) => toast.error(errorMessage(error)),
              })
            }}
          >
            {remove.isPending && <Loader2 className="animate-spin" />}
            Delete forever
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
