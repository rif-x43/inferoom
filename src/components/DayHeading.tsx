/** A day's load as a title ('4 classes, 1 quiz') over a smaller line: when, or which day. */
export function DayHeading({ title, subtitle }: { title: string; subtitle: string | null }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-pretty">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground tabular-nums">{subtitle}</p>}
    </div>
  )
}
