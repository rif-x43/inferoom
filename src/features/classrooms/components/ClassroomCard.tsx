import { ChevronRight, Users } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import type { MyClassroom } from '@/features/classrooms/api/classrooms'
import { roleLabel } from '@/lib/roles'

export function ClassroomCard({ classroom }: { classroom: MyClassroom }) {
  return (
    <Link
      to={`/c/${classroom.id}`}
      className="group flex flex-col gap-4 rounded-3xl border bg-card p-5 transition-colors outline-none hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-lg font-bold">
          {classroom.name.slice(0, 1).toUpperCase()}
        </span>
        {classroom.role !== 'member' && (
          <Badge variant="secondary" className="rounded-full">
            {roleLabel[classroom.role]}
          </Badge>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h2 className="truncate text-lg font-semibold">{classroom.name}</h2>
        {classroom.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{classroom.description}</p>
        )}
      </div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Users className="size-4" />
          {classroom.member_count} {classroom.member_count === 1 ? 'member' : 'members'}
        </span>
        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  )
}
