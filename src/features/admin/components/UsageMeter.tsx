import { formatBytes } from '@/features/admin/format'
import { cn } from '@/lib/utils'

type UsageMeterProps = {
  label: string
  used: number
  limit: number
}

/** How much of a free-tier allowance is used. Turns amber, with words, from 80 %. */
export function UsageMeter({ label, used, limit }: UsageMeterProps) {
  const share = used / limit
  const percent = Math.round(share * 100)
  const high = share >= 0.8
  const percentText = used > 0 && percent < 1 ? 'Under 1%' : `${String(percent)}%`

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm tabular-nums">
          {formatBytes(used)} of {formatBytes(limit)}
        </p>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={`${percentText} of the free tier`}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn('h-full rounded-full', high ? 'bg-status-changed' : 'bg-primary')}
          style={{ width: `${String(Math.min(100, Math.max(used > 0 ? 1 : 0, share * 100)))}%` }}
        />
      </div>
      <p className={cn('text-xs', high ? 'text-status-changed-text' : 'text-faint')}>
        {high
          ? `${percentText} used. Close to the free limit: time to clean up or plan ahead.`
          : `${percentText} of the free tier`}
      </p>
    </div>
  )
}
