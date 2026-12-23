// Dev-only: every token and component in one page, for design review in both themes.
import type { ReactNode } from 'react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ListRow } from '@/components/ListRow'
import { PageHeader } from '@/components/PageHeader'
import { RoleBadge } from '@/components/RoleBadge'
import { SectionHeader } from '@/components/SectionHeader'
import { SegmentedControl } from '@/components/SegmentedControl'
import { EmptyState } from '@/components/states/EmptyState'
import { UserAvatar } from '@/components/UserAvatar'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MemberSheet, type MemberProfile } from '@/features/members/components/MemberSheet'
import { useTheme, type ThemePreference } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { COURSE, RULE, SLOTS } from './samples'
import { WeekStrip } from './WeekStrip'

const member: MemberProfile = {
  userId: '7d1f6c2a-0b7e-4c55-9a52-0c1b3f2e9a10',
  name: 'Nusrat Jahan',
  avatarUrl: null,
  bio: 'CR, section A. Ask me about the routine. রুটিন নিয়ে প্রশ্ন থাকলে জানাও।',
  role: 'moderator',
  sectionLabel: 'Lab group A1',
  joinedOn: '2026-12-21',
  studentId: '20220104054',
}

// Ids chosen so the eight people land on eight different tones.
const PEOPLE = [
  ['u-01', 'Nusrat Jahan'],
  ['u-02', 'Rif Ahsan'],
  ['u-03', 'Tanvir Hasan'],
  ['u-04', 'Sadia Islam'],
  ['u-05', 'Arif'],
  ['u-06', 'Mim Akter'],
  ['u-07', 'Fahim Khan'],
  ['u-08', 'Raisa'],
] as const

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-t pt-8">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {note && <p className="max-w-2xl text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  )
}

function Swatch({ name, varName, text }: { name: string; varName: string; text?: string }) {
  return (
    <div className="space-y-2">
      <div className="h-12 rounded-lg border" style={{ background: `var(${varName})` }} />
      <div className="text-sm">{name}</div>
      <div className="text-xs text-faint">{text ?? varName}</div>
    </div>
  )
}

/** Shows a button in a forced state (hover/pressed can't be screenshotted otherwise). */
function StateRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className="w-20 text-sm text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

export function DesignSystemPage() {
  const theme = useTheme()
  const [view, setView] = useState<'day' | 'week'>('day')
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <TooltipProvider delayDuration={300}>
      <div className="mx-auto max-w-5xl space-y-section px-page py-8">
        <PageHeader
          title="Design system"
          context="Tokens and components, docs/design.md"
          actions={
            <SegmentedControl<ThemePreference>
              label="Theme"
              value={theme.preference}
              onChange={theme.setPreference}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          }
        />

        <Block
          title="Type"
          note="Six sizes, two weights, tabular figures everywhere. Plus Jakarta Sans, Noto Sans Bengali for Bangla."
        >
          <div className="space-y-3">
            {(
              [
                ['text-3xl', '32 / 40', 'Big numbers only'],
                ['text-2xl', '24 / 32', 'Page title'],
                ['text-xl', '20 / 28', 'Sheet title, empty state'],
                ['text-base', '16 / 24', 'Body, list row title'],
                ['text-sm', '14 / 20', 'Meta, section header, controls'],
                ['text-xs', '12 / 16', 'Axis labels, badges, fine print'],
              ] as const
            ).map(([cls, size, use]) => (
              <div key={cls} className="flex items-baseline gap-4">
                <span className="w-16 shrink-0 text-xs text-faint">{size}</span>
                <span className={cn(cls, 'min-w-0 flex-1 font-semibold')}>
                  Next · 10:30 CSE2203
                </span>
                <span className="hidden text-sm text-muted-foreground md:block">{use}</span>
              </div>
            ))}
            <p className="text-base">
              Regular 400: আজকের ক্লাস বাতিল, স্যার ১৫ মিনিট দেরিতে আসবেন। Banglish: aj class nai.
            </p>
            <p className="text-base font-semibold">Semibold 600: 8:00 9:15 10:30 11:45 12:50</p>
          </div>
        </Block>

        <Block
          title="Colour"
          note="Navy-grey neutrals at the brand hue with very low chroma. Hairlines and state layers are the foreground at low alpha. Selected is always stronger than hover."
        >
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Swatch name="Background" varName="--background" />
            <Swatch name="Card" varName="--card" />
            <Swatch name="Popover" varName="--popover" />
            <Swatch name="Muted" varName="--muted" text="Skeletons, secondary buttons" />
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {(
              [
                ['Hover', 'bg-hover', 'foreground 5–6%'],
                ['Pressed', 'bg-pressed', 'foreground 10–11%'],
                ['Selected', 'bg-selected', 'accent 13–17%'],
                ['Border', 'border-2', 'foreground 9–10%'],
              ] as const
            ).map(([name, cls, note]) => (
              <div key={name} className="space-y-2">
                <div className="rounded-lg border bg-card p-2">
                  <div className={cn('flex h-10 items-center rounded-md px-3 text-sm', cls)}>
                    {name}
                  </div>
                </div>
                <div className="text-xs text-faint">{note}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            <p className="text-foreground">Primary text: CSE2201 Database Systems</p>
            <p className="text-muted-foreground">Muted text: Dr. Rahman, Section A</p>
            <p className="text-faint">Faint text: 5 classes · 8:00–3:20</p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Swatch name="Accent" varName="--accent" text="Text, markers, now, exams" />
            <Swatch name="Primary" varName="--primary" text="Filled buttons" />
            <Swatch name="Destructive" varName="--destructive" text="Cancelled, delete, errors" />
            <Swatch name="Changed" varName="--status-changed" text="Room, time, late, moved" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex h-16 items-center rounded-lg border bg-tint-today px-4 text-sm">
              <span className="grid size-8 place-items-center rounded-full bg-accent font-semibold text-accent-foreground">
                23
              </span>
              <span className="ml-3 text-muted-foreground">Today tint, accent 8%</span>
            </div>
            <div className="flex h-16 items-center rounded-lg border bg-tint-holiday px-4 text-sm text-muted-foreground">
              Holiday tint, neutral 7%
            </div>
          </div>
        </Block>

        <Block
          title="Status"
          note="A word first. Three colours at most, and no course hue sits near them: red for cancelled, one amber for any change, the accent for exams. Deadlines and holidays get no colour."
        >
          <ul className="divide-y border-y">
            <ListRow
              leading="9:40"
              marker={RULE.violet}
              state="struck"
              title={
                <>
                  <span className="font-semibold">CSE2206</span> Numerical Methods
                </>
              }
              trailing="7A01"
              trailingMeta={<span className="text-status-cancelled">Cancelled</span>}
            />
            <ListRow
              leading="8:50"
              marker={RULE.plum}
              title={
                <>
                  <span className="font-semibold">HUM2207</span>{' '}
                  <span className="text-muted-foreground">অর্থনীতি</span>
                </>
              }
              trailing="7B04"
              trailingMeta={<span className="text-status-changed-text">Room changed</span>}
            />
            <ListRow
              leading="11:00"
              marker={RULE.pink}
              title={
                <>
                  <span className="font-semibold">MATH2209</span>{' '}
                  <span className="text-muted-foreground">Linear Algebra</span>
                </>
              }
              meta={
                <span className="text-status-changed-text">Moved from Thu 8:00 · +15 min late</span>
              }
              trailing="7A01"
            />
            <ListRow
              leading="8:00"
              marker={RULE.cyan}
              title={<span className="font-semibold text-status-exam">CT2 · CSE2203</span>}
              meta="Syllabus: graphs, shortest paths"
              trailing="7A01"
            />
            <ListRow
              leading="11:59"
              title={
                <>
                  <span className="font-semibold">Due</span> · Assignment 3
                </>
              }
              meta="CSE2201 Database Systems"
            />
          </ul>
          <div className="grid grid-cols-3 gap-2 md:max-w-md">
            {(
              [
                ['16', 'Holiday', 'bg-tint-holiday'],
                ['23', 'CT2 · CSE2203', 'bg-tint-today'],
                ['24', 'Moved · CSE2206', ''],
              ] as const
            ).map(([date, label, tint]) => (
              <div key={date} className={cn('h-20 rounded-lg border p-2 text-xs', tint)}>
                <span
                  className={cn(
                    'grid size-6 place-items-center rounded-full text-sm',
                    date === '23' && 'bg-accent font-semibold text-accent-foreground',
                  )}
                >
                  {date}
                </span>
                <span className="mt-1 flex items-center gap-1">
                  {date === '24' && (
                    <span className="size-dot shrink-0 rounded-full bg-status-changed" />
                  )}
                  {date === '23' && (
                    <span className="size-dot shrink-0 rounded-full bg-status-exam" />
                  )}
                  <span className={date === '16' ? 'text-muted-foreground' : ''}>{label}</span>
                </span>
              </div>
            ))}
          </div>
        </Block>

        <Block
          title="Course palette"
          note="Eight cool hues at one lightness and chroma per theme, the same hues in both. A 3 px rule in lists and blocks, a 6 px dot in compact spots. The course code always appears too."
        >
          <div className="grid grid-cols-4 gap-4 md:grid-cols-8">
            {SLOTS.map((c) => (
              <div key={c} className="space-y-2">
                <div className={cn('h-12 rounded-lg', RULE[c])} />
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={cn('size-dot rounded-full', RULE[c])} />
                  {c}
                </div>
              </div>
            ))}
          </div>
          <ul className="divide-y border-y">
            {SLOTS.slice(0, 4).map((c, i) => (
              <ListRow
                key={c}
                leading={['8:00', '8:50', '9:40', '10:50'][i]}
                marker={RULE[c]}
                title={
                  <>
                    <span className="font-semibold">{COURSE[c]}</span>{' '}
                    <span className="text-muted-foreground">
                      {
                        [
                          'Database Systems',
                          'Database Systems Lab',
                          'Algorithms',
                          'Algorithms Lab',
                        ][i]
                      }
                    </span>
                  </>
                }
                trailing={`7A0${String(i + 1)}`}
              />
            ))}
          </ul>
          <WeekStrip />
        </Block>

        <Block
          title="Spacing and shape"
          note="4 px grid. Named gaps: 4 / 8 / 12 / 16 / 24, section 32, page gutter 16 phone and 32 from 768 px, list row 56, controls 44 on touch and 36 with a mouse. Radius 4 / 8 / 12 / 16 / 24 and full for pills."
        >
          <div className="flex flex-wrap items-end gap-6">
            {[1, 2, 3, 4, 6, 8].map((n) => (
              <div key={n} className="space-y-2 text-center">
                <div className="bg-accent" style={{ width: n * 4, height: n * 4 }} />
                <div className="text-xs text-faint">{n * 4}</div>
              </div>
            ))}
            {(['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl'] as const).map(
              (r) => (
                <div key={r} className="space-y-2 text-center">
                  <div className={cn('size-12 border-2 border-border-strong', r)} />
                  <div className="text-xs text-faint">{r.replace('rounded-', '')}</div>
                </div>
              ),
            )}
          </div>
        </Block>

        <Block
          title="Motion"
          note="One easing, cubic-bezier(0.2, 0, 0, 1). 150 ms for popovers and state changes, 200 ms for sheets and view changes. Only sheets, popovers, sidebar, view and range changes, and list insert or remove. Nothing bounces; reduced motion turns it all off."
        >
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSheetOpen(true)
              }}
            >
              Open member sheet
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">Open popover</Button>
              </PopoverTrigger>
              <PopoverContent>
                <p className="font-semibold">CSE2203 CT 2</p>
                <p className="text-sm text-muted-foreground">Wed 23 Dec, 8:50 AM, 7A01</p>
              </PopoverContent>
            </Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline">Hover for tooltip</Button>
              </TooltipTrigger>
              <TooltipContent>Routine (R)</TooltipContent>
            </Tooltip>
            <Button
              variant="outline"
              onClick={() =>
                toast.success('Class cancelled', {
                  action: { label: 'Undo', onClick: () => undefined },
                })
              }
            >
              Show toast
            </Button>
          </div>
        </Block>

        <Block
          title="Buttons"
          note="Pill shape. Hover, pressed, focus-visible, disabled and loading in every variant."
        >
          <div className="space-y-3">
            <StateRow label="Default">
              <Button>Save changes</Button>
              <Button variant="secondary">Cancel</Button>
              <Button variant="outline">Change section</Button>
              <Button variant="ghost">Today</Button>
              <Button variant="destructive">Delete</Button>
              <Button variant="link">Edit dates</Button>
            </StateRow>
            <StateRow label="Hover">
              <Button className="bg-primary-hover">Save changes</Button>
              <Button variant="secondary" className="bg-pressed">
                Cancel
              </Button>
              <Button variant="outline" className="bg-hover">
                Change section
              </Button>
              <Button variant="ghost" className="bg-hover">
                Today
              </Button>
            </StateRow>
            <StateRow label="Focus">
              <Button className="outline-2 outline-offset-2 outline-ring">Save changes</Button>
              <Button variant="outline" className="outline-2 outline-offset-2 outline-ring">
                Change section
              </Button>
            </StateRow>
            <StateRow label="Disabled">
              <Button disabled>Save changes</Button>
              <Button variant="outline" disabled>
                Change section
              </Button>
            </StateRow>
            <StateRow label="Loading">
              <Button loading>Save changes</Button>
              <Button variant="outline" loading>
                Change section
              </Button>
            </StateRow>
          </div>
        </Block>

        <Block title="Inputs and controls">
          <div className="grid max-w-2xl gap-4 md:grid-cols-2">
            <Input placeholder="Display name" />
            <Input
              defaultValue="Nusrat Jahan"
              className="outline-2 outline-offset-2 outline-ring"
            />
            <Input defaultValue="ab" aria-invalid="true" />
            <Input defaultValue="Disabled" disabled />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'day', label: 'Day' },
                { value: 'week', label: 'Week' },
              ]}
            />
            <Select defaultValue="mine">
              <SelectTrigger aria-label="Show classes for">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mine">My classes (A1)</SelectItem>
                <SelectItem value="all">All sections</SelectItem>
              </SelectContent>
            </Select>
            <SegmentedControl
              label="Filter"
              size="sm"
              value="all"
              onChange={() => undefined}
              options={[
                { value: 'all', label: 'All' },
                { value: 'exams', label: 'Exams' },
                { value: 'deadlines', label: 'Deadlines' },
                { value: 'changes', label: 'Changes' },
              ]}
            />
          </div>
        </Block>

        <Block
          title="List rows and section headers"
          note="One row component for classes, agenda, members and classrooms."
        >
          <div className="max-w-2xl space-y-6">
            <div className="space-y-2">
              <SectionHeader
                title="Today"
                count={4}
                action={
                  <Button variant="ghost" size="sm">
                    See week
                  </Button>
                }
              />
              <ul className="divide-y border-y">
                <ListRow
                  leading="8:00"
                  marker={RULE.cyan}
                  state="past"
                  title={
                    <>
                      <span className="font-semibold">CSE2203</span>{' '}
                      <span className="text-muted-foreground">Algorithms</span>
                    </>
                  }
                  meta="Dr. Hossain"
                  trailing="7A01"
                />
                <ListRow
                  leading="9:40"
                  marker={RULE.green}
                  state="current"
                  title={
                    <>
                      <span className="font-semibold">CSE2201</span>{' '}
                      <span className="text-muted-foreground">Database Systems</span>
                    </>
                  }
                  meta="Now · 12 min left"
                  trailing="7A02"
                  onClick={() => undefined}
                />
                <ListRow
                  leading="11:00"
                  marker={RULE.teal}
                  state="struck"
                  title={
                    <>
                      <span className="font-semibold">CSE2202</span> Database Systems Lab
                    </>
                  }
                  meta="Ms. Akter, Lab group A1"
                  trailing="Lab 1"
                  trailingMeta={<span className="text-status-cancelled">Cancelled</span>}
                />
                <ListRow
                  leading="2:30"
                  marker={RULE.plum}
                  title={
                    <>
                      <span className="font-semibold">HUM2207</span>{' '}
                      <span className="text-muted-foreground">অর্থনীতি</span>
                    </>
                  }
                  meta="Ms. Nahar"
                  trailing="7B03"
                  trailingMeta={<span className="text-status-changed-text">+15 min</span>}
                />
              </ul>
            </div>
            <div className="space-y-2">
              <SectionHeader title="Members" count={3} />
              <ul className="divide-y border-y">
                <ListRow
                  leading={
                    <UserAvatar userId={member.userId} name={member.name} src={null} size="lg" />
                  }
                  title={member.name}
                  meta="Lab group A1"
                  trailing={<RoleBadge role="moderator" />}
                  onClick={() => {
                    setSheetOpen(true)
                  }}
                />
                <ListRow
                  leading={
                    <UserAvatar userId="b2" name="Mohammed Rif Ahsan" src={null} size="lg" />
                  }
                  title="Mohammed Rif Ahsan"
                  meta="Section A"
                  trailing={<RoleBadge role="admin" />}
                />
                <ListRow
                  leading={<UserAvatar userId="c3" name="Tanvir Hasan" src={null} size="lg" />}
                  title="Tanvir Hasan"
                  meta="Lab group B2"
                />
              </ul>
            </div>
          </div>
        </Block>

        <Block
          title="Avatars"
          note="Photo, or initials on a soft tone of one of the eight course hues, picked from the user id so a person looks the same everywhere."
        >
          <div className="flex flex-wrap items-center gap-3">
            {PEOPLE.map(([id, name]) => (
              <UserAvatar key={id} userId={id} name={name} src={null} size="lg" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <UserAvatar userId={member.userId} name={member.name} src={null} size="sm" />
            <UserAvatar userId={member.userId} name={member.name} src={null} size="md" />
            <UserAvatar userId={member.userId} name={member.name} src={null} size="lg" />
            <UserAvatar userId={member.userId} name={member.name} src={null} size="xl" />
          </div>
        </Block>

        <Block
          title="Empty, loading and logo"
          note="Empty states use a still orbit: a closed ring with the dot resting on it. Only loading moves."
        >
          <div className="grid gap-8 md:grid-cols-2">
            <EmptyState
              title="No classes today"
              message="Next: Sun 8:00 AM, CSE2203 Algorithms in 7A01."
              action={<Button variant="outline">See the week</Button>}
            />
            <div className="space-y-2" aria-busy="true" aria-label="Loading">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex min-h-row items-start gap-4 border-b py-3">
                  <Skeleton className="h-5 w-12" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/5" />
                    <Skeleton className="h-4 w-2/5" />
                  </div>
                  <Skeleton className="h-5 w-10" />
                </div>
              ))}
            </div>
            <EmptyState
              size="compact"
              title="Nothing due this week"
              message="Deadlines your CR adds will show up here."
            />
            <div className="flex items-center gap-6">
              <Logo variant="lockup" className="h-8" />
              <Logo variant="mark" decorative className="size-8" />
              <span className="text-xs text-faint">Light theme: app icon placeholder</span>
            </div>
          </div>
        </Block>

        <Block
          title="Sheet"
          note="Bottom sheet on phones, right panel from 768 px. Used for item details and member profiles."
        >
          <Button
            variant="outline"
            onClick={() => {
              setSheetOpen(true)
            }}
          >
            Open member sheet
          </Button>
        </Block>

        <MemberSheet
          member={member}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          actions={
            <>
              <Button variant="outline">Make member</Button>
              <Button variant="ghost" className="text-destructive">
                Remove from classroom
              </Button>
            </>
          }
        />
      </div>
    </TooltipProvider>
  )
}
