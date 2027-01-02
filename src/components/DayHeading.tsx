/** What a day holds ('1 CT, 4 Classes') over its date. */
export function DayHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-pretty">{title}</h2>
      <p className="text-sm text-muted-foreground tabular-nums">{subtitle}</p>
    </div>
  )
}
