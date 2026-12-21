import { Loader2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
import { Button } from '@/components/ui/button'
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
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { useDeleteSection, useSaveSection } from '@/features/routine/hooks/useSchedule'
import { dbErrorMessage } from '@/lib/errors'

const TOP_LEVEL = 'top-level'

type SectionDialogProps = {
  classroomId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  sections: ScheduleSection[]
  section?: ScheduleSection
}

export function SectionDialog({ open, onOpenChange, ...props }: SectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <SectionForm
          key={props.section?.id ?? 'new'}
          {...props}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function SectionForm({
  classroomId,
  sections,
  section,
  onDone,
}: Omit<SectionDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const [name, setName] = useState(section?.name ?? '')
  const [parentId, setParentId] = useState(section?.parent_id ?? TOP_LEVEL)
  const save = useSaveSection(classroomId)
  const remove = useDeleteSection(classroomId)

  // One level deep: only top-level sections can hold lab groups, and a section that
  // already has lab groups can't become one.
  const hasChildren = section ? sections.some((s) => s.parent_id === section.id) : false
  const parentOptions = sections.filter((s) => !s.parent_id && s.id !== section?.id)
  const valid = name.trim().length > 0

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: section?.id,
        input: { name: name.trim(), parent_id: parentId === TOP_LEVEL ? null : parentId },
      },
      {
        onSuccess: () => {
          toast.success(section ? 'Section updated' : 'Section added')
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl">{section ? 'Edit section' : 'Add a section'}</DialogTitle>
        <DialogDescription>
          Sections split the batch, like A and B. Lab groups (A1, A2) sit under a section.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="section-name">Name</Label>
        <Input
          id="section-name"
          placeholder="A"
          value={name}
          maxLength={20}
          onChange={(e) => {
            setName(e.target.value)
          }}
          autoFocus={!section}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="section-parent">Part of</Label>
        <Select value={parentId} onValueChange={setParentId} disabled={hasChildren}>
          <SelectTrigger id="section-parent" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TOP_LEVEL}>Nothing, it's a main section</SelectItem>
            {parentOptions.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                Lab group of {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasChildren && (
          <p className="text-xs text-muted-foreground">
            It has lab groups, so it stays a main section.
          </p>
        )}
      </div>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {dbErrorMessage(save.error, { '23505': 'A section with this name already exists.' })}
        </p>
      )}

      <DialogFooter className="gap-2 sm:justify-between">
        {section ? (
          <ConfirmDeleteButton
            label="Delete section"
            title={`Delete section ${section.name}?`}
            description={
              hasChildren
                ? 'Its lab groups are deleted too. Members in it go back to having no section.'
                : 'Members in it go back to having no section.'
            }
            pending={remove.isPending}
            onConfirm={() =>
              remove.mutateAsync(section.id).then(
                () => {
                  toast.success('Section deleted')
                  onDone()
                },
                (error: unknown) => {
                  toast.error(
                    dbErrorMessage(error, {
                      '23503':
                        'Classes or events still use this section (or its lab groups). Move or remove them first.',
                    }),
                  )
                  throw error
                },
              )
            }
          />
        ) : (
          <span />
        )}
        <Button type="submit" className="rounded-full" disabled={!valid || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {section ? 'Save changes' : 'Add section'}
        </Button>
      </DialogFooter>
    </form>
  )
}
