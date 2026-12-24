type StatTileProps = {
  label: string
  value: string
  /** One quiet line of context: the change this week, a second number. */
  note?: string
}

/** One figure. Lives inside a <dl> grid. */
export function StatTile({ label, value, note }: StatTileProps) {
  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
      {note && <dd className="mt-1 text-xs text-faint">{note}</dd>}
    </div>
  )
}
