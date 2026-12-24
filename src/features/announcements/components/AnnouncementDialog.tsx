import { Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  announcementCategories,
  type Announcement,
  type AnnouncementCategory,
} from '@/features/announcements/api/announcements'
import { useSaveAnnouncement } from '@/features/announcements/hooks/useAnnouncements'
import { categoryLabel } from '@/features/announcements/model'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { sectionLabel, sortSections } from '@/features/routine/model'
import { dbErrorMessage } from '@/lib/errors'

const WHOLE_CLASS = 'all'
const TITLE_MAX = 120
const BODY_MAX = 5000
const CATEGORY_OPTIONS = announcementCategories.map((value) => ({
  value,
  label: categoryLabel[value],
}))

/** Who will see the post, in the words of the picked audience. */
function audienceNote(section: ScheduleSection | undefined) {
  if (!section) return 'Everyone in the classroom sees it.'
  const lab = section.parent_id ? '' : ' and its lab groups'
  return `Only ${sectionLabel(section)}${lab}, moderators and admins see it.`
}

type AnnouncementDialogProps = {
  classroomId: string
  sections: ScheduleSection[]
  /** A post to edit; leave out to write a new one. */
  existing?: Announcement
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Give it a new key each time it opens, so the form starts from `existing` again. */
export function AnnouncementDialog({ open, onOpenChange, ...props }: AnnouncementDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <AnnouncementForm
          {...props}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function AnnouncementForm({
  classroomId,
  sections,
  existing,
  onDone,
}: Omit<AnnouncementDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const [category, setCategory] = useState<AnnouncementCategory>(existing?.category ?? 'general')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [body, setBody] = useState(existing?.body ?? '')
  const [sectionId, setSectionId] = useState(existing?.section_id ?? WHOLE_CLASS)
  const [pinned, setPinned] = useState(existing ? existing.pinned_at !== null : false)
  const save = useSaveAnnouncement(classroomId)

  const valid = title.trim() !== '' && body.trim().length <= BODY_MAX

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    save.mutate(
      {
        existing,
        input: {
          category,
          title: title.trim(),
          body: body.trim() || null,
          section_id: sectionId === WHOLE_CLASS ? null : sectionId,
          pinned,
        },
      },
      {
        onSuccess: () => {
          toast.success(existing ? 'Saved' : 'Posted')
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">
          {existing ? 'Edit announcement' : 'New announcement'}
        </DialogTitle>
        <DialogDescription>
          {audienceNote(sections.find((s) => s.id === sectionId))}
        </DialogDescription>
      </DialogHeader>

      <SegmentedControl
        label="Category"
        options={CATEGORY_OPTIONS}
        value={category}
        onChange={setCategory}
        className="w-full [&>button]:flex-1"
      />

      <div className="space-y-2">
        <Label htmlFor="announcement-title">Title</Label>
        <Input
          id="announcement-title"
          placeholder={category === 'exam' ? 'CT 2 syllabus' : 'No class on Sunday'}
          value={title}
          maxLength={TITLE_MAX}
          onChange={(e) => {
            setTitle(e.target.value)
          }}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="announcement-body">
          Details <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <textarea
          id="announcement-body"
          rows={6}
          maxLength={BODY_MAX}
          value={body}
          placeholder="Links to Drive or Classroom become clickable."
          onChange={(e) => {
            setBody(e.target.value)
          }}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base placeholder:text-faint focus-visible:outline-none md:text-sm"
        />
      </div>

      {sections.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="announcement-audience">Send to</Label>
          <Select value={sectionId} onValueChange={setSectionId}>
            <SelectTrigger id="announcement-audience" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={WHOLE_CLASS}>Whole class</SelectItem>
              {sortSections(sections).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {sectionLabel(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Checkbox
          checked={pinned}
          onCheckedChange={(checked) => {
            setPinned(checked === true)
          }}
        />
        Pin to the top
      </label>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, {
            '23503': 'That section was just removed. Pick another and try again.',
            '23514': `Keep the title under ${String(TITLE_MAX)} characters and the details under ${String(BODY_MAX)}.`,
            '42501': 'Only moderators and admins can post announcements.',
          })}
        </p>
      )}

      <DialogFooter>
        <Button type="submit" disabled={!valid || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {existing ? 'Save changes' : 'Post'}
        </Button>
      </DialogFooter>
    </form>
  )
}
