import { Loader2, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useUser } from '@/features/auth/hooks/useAuth'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { useLeaveClassroom } from '@/features/members/hooks/useMembers'
import { errorMessage } from '@/lib/errors'

export function LeaveClassroomButton({ classroom }: { classroom: MyClassroom }) {
  const user = useUser()
  const navigate = useNavigate()
  const leave = useLeaveClassroom(classroom.id, user.id)

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="w-full justify-start rounded-2xl text-destructive">
          <LogOut />
          Leave classroom
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Leave {classroom.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            You'll need a new invite to come back.
            {classroom.role === 'admin' &&
              ' If you are the only admin, make someone else admin first.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Stay</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => {
              leave.mutate(undefined, {
                onSuccess: () => {
                  toast.success(`You left ${classroom.name}`)
                  void navigate('/', { replace: true })
                },
                onError: (error) => toast.error(errorMessage(error)),
              })
            }}
          >
            {leave.isPending && <Loader2 className="animate-spin" />}
            Leave
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
