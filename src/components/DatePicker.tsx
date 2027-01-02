import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  addDays,
  addMonths,
  formatDate,
  formatDayLong,
  formatDayMedium,
  formatMonth,
  monthGridDates,
  orderedWeekdays,
  WEEKDAY_SHORT,
  weekdayOf,
} from '@/lib/time'
import { cn } from '@/lib/utils'

type DatePickerProps = {
  id?: string
  /** 'YYYY-MM-DD', or '' for none yet. */
  value: string
  onChange: (date: string) => void
  /** Days before this one can't be picked. */
  min?: string
  /** 0 = Sunday; the classroom's first day of the week. */
  weekStart?: number
  placeholder?: string
  /** Plain text without a box or icon, for a popup's own rows. */
  bare?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
}

/** The device's date, for the today ring. */
function deviceToday() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** A field that opens a month to pick a day from, styled like the other inputs. */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  weekStart = 0,
  placeholder = 'Pick a date',
  bare = false,
  ...aria
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const shown = value ? `${WEEKDAY_SHORT[weekdayOf(value)]}, ${formatDate(value)}` : placeholder

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          // A label of its own replaces the text, so it carries the date too.
          aria-label={aria['aria-label'] && `${aria['aria-label']}: ${shown}`}
          aria-invalid={aria['aria-invalid']}
          className={cn(bare ? bareFieldClass : fieldClass, !value && 'text-muted-foreground')}
        >
          {/* A popup's row has little room, and its month shows the year. */}
          <span className="truncate">{bare && value ? formatDayMedium(value) : shown}</span>
          {bare ? (
            <ChevronDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
          ) : (
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-3">
        <MonthPicker
          value={value}
          min={min}
          weekStart={weekStart}
          onPick={(date) => {
            onChange(date)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

/** The trigger of a picker field: the same box as <Input>, with an icon at the end. */
export const fieldClass =
  'flex h-control w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-base tabular-nums transition-colors outline-none hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive data-[state=open]:border-primary'

/** The same trigger as plain text. */
export const bareFieldClass =
  'flex h-control min-w-0 cursor-pointer items-center gap-1 rounded-md text-left tabular-nums outline-none hover:text-accent focus-visible:ring-2 focus-visible:ring-ring aria-invalid:text-destructive data-[state=open]:text-accent'

function MonthPicker({
  value,
  min,
  weekStart,
  onPick,
}: {
  value: string
  min: string | undefined
  weekStart: number
  onPick: (date: string) => void
}) {
  const today = deviceToday()
  // The day that holds keyboard focus; arrow keys move it, across months too.
  const [focus, setFocus] = useState(value || today)
  const month = focus.slice(0, 7)
  const dates = monthGridDates(month, weekStart)
  const blocked = (date: string) => min !== undefined && date < min

  const moveTo = (date: string) => {
    setFocus(date)
    // After the render that may show a new month.
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`[data-picker-date="${date}"]`)?.focus()
    })
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    moveTo(addDays(focus, step))
  }

  const shiftMonth = (by: number) => {
    setFocus(`${addMonths(month, by)}-01`)
  }

  return (
    <div className="w-64 space-y-2">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => {
            shiftMonth(-1)
          }}
        >
          <ChevronLeft />
        </Button>
        <p className="text-sm font-semibold" aria-live="polite">
          {formatMonth(month)}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Next month"
          onClick={() => {
            shiftMonth(1)
          }}
        >
          <ChevronRight />
        </Button>
      </div>

      <div className="grid grid-cols-7 text-center text-xs text-faint" aria-hidden="true">
        {orderedWeekdays(weekStart).map((d) => (
          <span key={d} className="py-1">
            {WEEKDAY_SHORT[d]?.slice(0, 2)}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1" role="grid" onKeyDown={onKeyDown}>
        {dates.map((date) => {
          const picked = date === value
          const inMonth = date.slice(0, 7) === month
          return (
            <button
              key={date}
              type="button"
              data-picker-date={date}
              tabIndex={date === focus ? 0 : -1}
              disabled={blocked(date)}
              aria-pressed={picked}
              aria-label={formatDayLong(date)}
              onClick={() => {
                onPick(date)
              }}
              className={cn(
                'mx-auto grid size-9 cursor-pointer place-items-center rounded-full text-sm tabular-nums transition-colors outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30',
                !inMonth && 'text-faint',
                date === today && !picked && 'font-semibold text-accent',
                picked && 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover',
              )}
            >
              {Number(date.slice(8))}
            </button>
          )
        })}
      </div>

      <div className="flex justify-end border-t pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={blocked(today)}
          onClick={() => {
            onPick(today)
          }}
        >
          Today
        </Button>
      </div>
    </div>
  )
}
