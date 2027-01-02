import { ChevronDown, Clock } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { bareFieldClass, fieldClass } from '@/components/DatePicker'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatTime, toMinutes, toTimeValue } from '@/lib/time'
import { cn } from '@/lib/utils'

type TimePickerProps = {
  id?: string
  /** 'HH:MM', 24-hour. */
  value: string
  onChange: (time: string) => void
  /** Minutes between choices. */
  step?: number
  /** Plain text without a box or icon, for a popup's own rows. */
  bare?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

/** A field that opens hour, minute and AM/PM columns, styled like the other inputs. */
export function TimePicker({
  id,
  value,
  onChange,
  step = 5,
  bare = false,
  ...aria
}: TimePickerProps) {
  const [open, setOpen] = useState(false)
  const minutes = toMinutes(value || '00:00')
  const hour24 = Math.floor(minutes / 60) % 24
  const minute = minutes % 60
  const pm = hour24 >= 12
  // The step's minutes, plus the current one if it falls between them (a 23:59 deadline).
  const minuteChoices = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step)
  if (!minuteChoices.includes(minute)) {
    minuteChoices.push(minute)
    minuteChoices.sort((a, b) => a - b)
  }

  const set = (h24: number, m: number) => {
    onChange(toTimeValue(h24 * 60 + m))
  }

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={aria['aria-label']}
          aria-invalid={aria['aria-invalid']}
          className={cn(bare ? bareFieldClass : fieldClass, !value && 'text-muted-foreground')}
        >
          <span className="truncate">{value ? formatTime(minutes) : 'Pick a time'}</span>
          {bare ? (
            <ChevronDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
          ) : (
            <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <div className="flex gap-1">
          <Column
            label="Hour"
            options={HOURS.map((h) => ({ value: h, label: String(h) }))}
            selected={hour24 % 12 || 12}
            onSelect={(h) => {
              set((h % 12) + (pm ? 12 : 0), minute)
            }}
          />
          <Column
            label="Minute"
            options={minuteChoices.map((m) => ({ value: m, label: String(m).padStart(2, '0') }))}
            selected={minute}
            onSelect={(m) => {
              set(hour24, m)
            }}
          />
          <Column
            label="AM or PM"
            options={[
              { value: 0, label: 'AM' },
              { value: 1, label: 'PM' },
            ]}
            selected={pm ? 1 : 0}
            onSelect={(p) => {
              set((hour24 % 12) + (p === 1 ? 12 : 0), minute)
            }}
          />
        </div>
        <div className="mt-2 flex justify-end border-t pt-2">
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setOpen(false)
            }}
          >
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function Column({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string
  options: { value: number; label: string }[]
  selected: number
  onSelect: (value: number) => void
}) {
  const list = useRef<HTMLDivElement>(null)
  // Centres the current choice once, when the picker opens; picks after that leave the
  // scroll where the hand put it.
  useLayoutEffect(() => {
    const el = list.current
    const picked = el?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (el && picked) el.scrollTop = picked.offsetTop - (el.clientHeight - picked.clientHeight) / 2
  }, [])

  return (
    <div
      ref={list}
      role="listbox"
      aria-label={label}
      className="flex h-56 w-16 snap-y [scrollbar-width:none] flex-col gap-1 overflow-y-auto overscroll-contain p-1"
    >
      {options.map((o) => {
        const picked = o.value === selected
        return (
          <button
            key={o.value}
            type="button"
            role="option"
            aria-selected={picked}
            onClick={() => {
              onSelect(o.value)
            }}
            className={cn(
              'h-9 shrink-0 cursor-pointer snap-center rounded-md text-sm tabular-nums transition-colors outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring',
              picked && 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
