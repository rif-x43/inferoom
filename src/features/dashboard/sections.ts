import {
  attachExamsToClasses,
  byTime,
  isStruck,
  summarizeDay,
  type Occurrence,
} from '@/features/calendar/model'
import { addDays, daysBetween } from '@/lib/time'

/** How far "Upcoming" looks: today and the four days after it. */
const UPCOMING_DAYS = 4

export type DayList = {
  title: 'Later today' | 'Tomorrow'
  items: Occurrence[]
  /** What still happens, so without anything cancelled. */
  count: number
  examFor: Map<string, Occurrence>
}

export type DashboardSections = {
  current: Occurrence | null
  next: Occurrence | null
  /** The first class on a later day. */
  upcomingClass: Occurrence | undefined
  /** The exam held in the class the card shows. */
  cardExam: Occurrence | undefined
  hadClasses: boolean
  /** Due today, then exams today or tomorrow. Empty groups are left out. */
  urgent: Occurrence[][]
  dayList: DayList | null
  upcoming: Occurrence[]
  upcomingCount: number
}

export const byDateTime = (a: Occurrence, b: Occurrence) =>
  a.date.localeCompare(b.date) || byTime(a, b)

const happening = (items: Occurrence[]) => items.filter((o) => !isStruck(o)).length

const offForHoliday = (o: Occurrence) => o.change?.kind === 'cancelled' && o.change.holiday !== null

/**
 * Sorts what's ahead into the dashboard's places, each thing once: the class card, the small
 * cards for what can't wait, the rest of today (tomorrow, once today is over), and the next days.
 */
export function planDashboard(
  all: Occurrence[],
  now: { date: string; minutes: number },
): DashboardSections {
  const tomorrow = addDays(now.date, 1)
  const timedOn = (date: string) =>
    attachExamsToClasses(all.filter((o) => o.date === date && o.start !== null).sort(byTime))

  const today = timedOn(now.date)
  const summary = summarizeDay(
    today.items.filter((o) => o.kind === 'class'),
    now.minutes,
  )
  const upcomingClass = all
    .filter((o) => o.kind === 'class' && o.date > now.date && !isStruck(o))
    .sort(byDateTime)[0]
  const shown = summary.current ?? summary.next
  const cardClass = shown ?? upcomingClass
  const cardExam = cardClass && timedOn(cardClass.date).examFor.get(cardClass.key)

  const over = (o: Occurrence) =>
    o.date < now.date || (o.date === now.date && o.end !== null && o.end <= now.minutes)
  // The class card names its exam only while it shows a class.
  const onCard = (o: Occurrence) => shown !== null && o.key === cardExam?.key

  const isDue = (o: Occurrence) => o.kind === 'deadline' && o.date === now.date
  const isSoonExam = (o: Occurrence) => o.kind === 'exam' && o.date <= tomorrow
  const canUrge = (o: Occurrence) => !isStruck(o) && !over(o) && !onCard(o)
  const urgent = [isDue, isSoonExam]
    .map((matches) => all.filter((o) => matches(o) && canUrge(o)).sort(byDateTime))
    .filter((group) => group.length > 0)
  const placed = new Set(urgent.flat().map((o) => o.key))
  if (shown) {
    placed.add(shown.key)
    if (cardExam) placed.add(cardExam.key)
  }

  const listDay = (title: DayList['title'], day: ReturnType<typeof timedOn>): DayList | null => {
    const items = day.items.filter(
      (o) => o.kind !== 'deadline' && !placed.has(o.key) && !over(o) && !offForHoliday(o),
    )
    return items.length > 0 ? { title, items, count: happening(items), examFor: day.examFor } : null
  }
  const dayList =
    listDay('Later today', today) ?? (shown ? null : listDay('Tomorrow', timedOn(tomorrow)))
  for (const o of dayList?.items ?? []) placed.add(o.key)

  const upcoming = all
    .filter((o) => {
      if (placed.has(o.key) || over(o) || daysBetween(now.date, o.date) > UPCOMING_DAYS)
        return false
      if (o.kind === 'exam' || o.kind === 'deadline') return true
      return (
        o.kind === 'class' &&
        o.date > now.date &&
        o.change !== null &&
        o.change.kind !== 'tentative' &&
        !offForHoliday(o)
      )
    })
    .sort(byDateTime)

  return {
    current: summary.current,
    next: summary.next,
    upcomingClass,
    cardExam,
    hadClasses: summary.count > 0,
    urgent,
    dayList,
    upcoming,
    upcomingCount: happening(upcoming),
  }
}

/** The next exam after tomorrow, for when nothing nearer is coming up. */
export function nextExam(all: Occurrence[], today: string) {
  return all
    .filter((o) => o.kind === 'exam' && !isStruck(o) && o.date > addDays(today, 1))
    .sort(byDateTime)[0]
}
