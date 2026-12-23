import { ListFilter, Loader2, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { FilterMenu } from '@/components/FilterMenu'
import { PageHeader } from '@/components/PageHeader'
import { SectionHeader } from '@/components/SectionHeader'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { DropdownMenuRadioItem } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import {
  announcementCategories,
  type Announcement,
  type AnnouncementFilter,
} from '@/features/announcements/api/announcements'
import { AnnouncementDetailsDialog } from '@/features/announcements/components/AnnouncementDetailsDialog'
import { AnnouncementDialog } from '@/features/announcements/components/AnnouncementDialog'
import { AnnouncementRow } from '@/features/announcements/components/AnnouncementRow'
import {
  useAnnouncementPages,
  usePinnedAnnouncements,
} from '@/features/announcements/hooks/useAnnouncements'
import { useMarkAnnouncementsSeen } from '@/features/announcements/hooks/useUnreadAnnouncements'
import { categoryLabel } from '@/features/announcements/model'
import { useCurrentClassroom } from '@/features/classrooms/hooks/useCurrentClassroom'
import type { ScheduleSection } from '@/features/routine/api/schedule'
import { useSchedule } from '@/features/routine/hooks/useSchedule'
import { errorMessage } from '@/lib/errors'
import { canModerate } from '@/lib/roles'

const isFilter = (value: string | null): value is AnnouncementFilter =>
  value === 'all' || announcementCategories.some((c) => c === value)

export function AnnouncementsPage() {
  const classroom = useCurrentClassroom()
  const editable = canModerate(classroom.role)
  const [params, setParams] = useSearchParams()
  const showParam = params.get('show')
  const filter: AnnouncementFilter = isFilter(showParam) ? showParam : 'all'

  useMarkAnnouncementsSeen(classroom.id)
  const pinned = usePinnedAnnouncements(classroom.id, filter)
  const pages = useAnnouncementPages(classroom.id, filter)
  // Only for "For Section A" labels and the audience picker; announcements still show without it.
  const schedule = useSchedule(classroom.id)
  const sections = schedule.data?.sections ?? []

  const [details, setDetails] = useState<{ open: boolean; announcement: Announcement | null }>({
    open: false,
    announcement: null,
  })
  // A new key per opening resets the form to the post being edited (or a blank one).
  const [compose, setCompose] = useState<{ open: boolean; existing?: Announcement; key: number }>({
    open: false,
    key: 0,
  })
  const openCompose = (existing?: Announcement) => {
    setCompose((c) => ({ open: true, existing, key: c.key + 1 }))
  }

  const setFilter = (next: AnnouncementFilter) => {
    setParams(
      (p) => {
        if (next === 'all') p.delete('show')
        else p.set('show', next)
        return p
      },
      { replace: true },
    )
  }

  // A failed "Show older" keeps the loaded announcements; only a first load with nothing shows the error.
  const pinnedItems = pinned.data ?? []
  const recentItems = pages.data?.pages.flat() ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Announcements"
        context={classroom.name}
        actions={
          <>
            {editable && (
              <Button
                onClick={() => {
                  openCompose()
                }}
              >
                <Plus />
                New announcement
              </Button>
            )}
            {/* Rightmost: across from the button on phones, at the row's end on desktop. */}
            <div className="ml-auto">
              <CategoryFilter value={filter} onChange={setFilter} />
            </div>
          </>
        }
      />

      {pinned.isPending || pages.isPending ? (
        <ListSkeleton />
      ) : !pinned.data || !pages.data ? (
        <ErrorState
          message={errorMessage(pinned.error ?? pages.error)}
          onRetry={() => {
            void pinned.refetch()
            void pages.refetch()
          }}
        />
      ) : pinnedItems.length === 0 && recentItems.length === 0 ? (
        filter === 'all' ? (
          <EmptyState
            title="No announcements yet"
            message={
              editable
                ? 'Post class updates, exam news and links here. Pin the ones people keep asking about.'
                : 'When your CRs post an update, it shows up here.'
            }
            action={
              editable && (
                <Button
                  onClick={() => {
                    openCompose()
                  }}
                >
                  <Plus />
                  New announcement
                </Button>
              )
            }
          />
        ) : (
          <EmptyState
            title={`No ${categoryLabel[filter].toLowerCase()} announcements`}
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setFilter('all')
                }}
              >
                Show all announcements
              </Button>
            }
          />
        )
      ) : (
        <>
          {pinnedItems.length > 0 && (
            <AnnouncementList
              title="Pinned"
              items={pinnedItems}
              sections={sections}
              onOpen={(announcement) => {
                setDetails({ open: true, announcement })
              }}
            />
          )}
          {recentItems.length > 0 && (
            <AnnouncementList
              title={
                filter !== 'all'
                  ? `${categoryLabel[filter]} announcements`
                  : pinnedItems.length > 0
                    ? 'Recent'
                    : 'All announcements'
              }
              items={recentItems}
              sections={sections}
              onOpen={(announcement) => {
                setDetails({ open: true, announcement })
              }}
            />
          )}
          {pages.hasNextPage && (
            <Button
              variant="outline"
              disabled={pages.isFetchingNextPage}
              onClick={() => {
                void pages.fetchNextPage()
              }}
            >
              {pages.isFetchingNextPage && <Loader2 className="animate-spin" />}
              Show older
            </Button>
          )}
          {pages.isFetchNextPageError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(pages.error)}
            </p>
          )}
        </>
      )}

      <AnnouncementDetailsDialog
        classroomId={classroom.id}
        sections={sections}
        announcement={details.announcement}
        open={details.open}
        onOpenChange={(open) => {
          setDetails((d) => ({ ...d, open }))
        }}
        editable={editable}
        onEdit={(announcement) => {
          setDetails((d) => ({ ...d, open: false }))
          openCompose(announcement)
        }}
      />
      {editable && (
        <AnnouncementDialog
          key={compose.key}
          classroomId={classroom.id}
          sections={sections}
          existing={compose.existing}
          open={compose.open}
          onOpenChange={(open) => {
            setCompose((c) => ({ ...c, open }))
          }}
        />
      )}
    </div>
  )
}

function AnnouncementList({
  title,
  items,
  sections,
  onOpen,
}: {
  title: string
  items: Announcement[]
  sections: ScheduleSection[]
  onOpen: (announcement: Announcement) => void
}) {
  return (
    <section className="space-y-2">
      <SectionHeader title={title} count={items.length} />
      <ul className="divide-y border-y">
        {items.map((a) => (
          <AnnouncementRow
            key={a.id}
            announcement={a}
            sections={sections}
            onClick={() => {
              onOpen(a)
            }}
          />
        ))}
      </ul>
    </section>
  )
}

// Most pressing first.
const FILTER_OPTIONS = [
  { value: 'all', label: 'All announcements' },
  { value: 'urgent', label: categoryLabel.urgent },
  { value: 'exam', label: categoryLabel.exam },
  { value: 'class', label: categoryLabel.class },
  { value: 'general', label: categoryLabel.general },
] as const satisfies readonly { value: AnnouncementFilter; label: string }[]

function CategoryFilter({
  value,
  onChange,
}: {
  value: AnnouncementFilter
  onChange: (value: AnnouncementFilter) => void
}) {
  const current = FILTER_OPTIONS.find((o) => o.value === value) ?? FILTER_OPTIONS[0]
  return (
    <FilterMenu
      icon={<ListFilter />}
      label={`Show: ${current.label}`}
      heading="Show announcements"
      active={value !== 'all'}
      value={value}
      onChange={(next) => {
        if (isFilter(next)) onChange(next)
      }}
    >
      {FILTER_OPTIONS.map((o) => (
        <DropdownMenuRadioItem key={o.value} value={o.value}>
          {o.label}
        </DropdownMenuRadioItem>
      ))}
    </FilterMenu>
  )
}

function ListSkeleton() {
  return (
    <ul className="divide-y border-y" aria-busy="true" aria-label="Loading announcements">
      {[0, 1, 2].map((i) => (
        <li key={i} className="space-y-2 py-4">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-3 w-full max-w-md" />
          <Skeleton className="h-3 w-32" />
        </li>
      ))}
    </ul>
  )
}
