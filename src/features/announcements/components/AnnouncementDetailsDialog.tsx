import { Loader2, Pencil, Pin, PinOff } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
import { LinkifiedText } from '@/components/LinkifiedText'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Announcement } from '@/features/announcements/api/announcements'
import { AnnouncementChips } from '@/features/announcements/components/AnnouncementChips'
import {
  useDeleteAnnouncement,
  usePinAnnouncement,
} from '@/features/announcements/hooks/useAnnouncements'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { errorMessage } from '@/lib/errors'
import { formatPostedFull } from '@/lib/time'

type AnnouncementDetailsDialogProps = {
  classroomId: string
  sections: ScheduleSection[]
  /** Kept while the dialog closes so its content doesn't vanish mid-animation. */
  announcement: Announcement | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Moderators and admins get Delete, Pin and Edit. */
  editable: boolean
  onEdit: (announcement: Announcement) => void
}

/** The whole announcement, with its links live; editors manage it from here. */
export function AnnouncementDetailsDialog({
  classroomId,
  sections,
  announcement: a,
  open,
  onOpenChange,
  editable,
  onEdit,
}: AnnouncementDetailsDialogProps) {
  const pin = usePinAnnouncement(classroomId)
  const remove = useDeleteAnnouncement(classroomId)
  const close = () => {
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {a && (
          <>
            <DialogHeader className="gap-3">
              <AnnouncementChips announcement={a} sections={sections} showPinned />
              <DialogTitle className="text-2xl leading-tight text-pretty">{a.title}</DialogTitle>
              <DialogDescription>
                {a.author && (
                  <span className="font-semibold text-foreground">{a.author.full_name} · </span>
                )}
                <time dateTime={a.created_at}>{formatPostedFull(a.created_at)}</time>
              </DialogDescription>
            </DialogHeader>

            {a.body && (
              <LinkifiedText text={a.body} className="border-t pt-5 text-base leading-relaxed" />
            )}

            {editable && (
              <DialogFooter className="gap-2 sm:justify-between">
                <ConfirmDeleteButton
                  label="Delete"
                  title={`Delete "${a.title}"?`}
                  description="It disappears for everyone in the classroom."
                  pending={remove.isPending}
                  onConfirm={() =>
                    remove.mutateAsync(a.id).then(
                      () => {
                        toast.success('Deleted')
                        close()
                      },
                      (error: unknown) => {
                        toast.error(errorMessage(error))
                        throw error
                      },
                    )
                  }
                />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    disabled={pin.isPending}
                    onClick={() => {
                      const pinned = a.pinned_at === null
                      pin.mutate(
                        { id: a.id, pinned },
                        {
                          onSuccess: () => {
                            toast.success(pinned ? 'Pinned to the top' : 'Unpinned')
                            close()
                          },
                          onError: (error) => {
                            toast.error(errorMessage(error))
                          },
                        },
                      )
                    }}
                  >
                    {pin.isPending ? (
                      <Loader2 className="animate-spin" />
                    ) : a.pinned_at ? (
                      <PinOff />
                    ) : (
                      <Pin />
                    )}
                    {a.pinned_at ? 'Unpin' : 'Pin'}
                  </Button>
                  <Button
                    onClick={() => {
                      onEdit(a)
                    }}
                  >
                    <Pencil />
                    Edit
                  </Button>
                </div>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
