import type { Occurrence } from '@/features/calendar/model'
import { DashboardRow } from '@/features/dashboard/components/DashboardRow'
import { FoldingList } from '@/features/dashboard/components/FoldingList'
import { NowNext } from '@/features/dashboard/components/NowNext'
import { UrgentCards } from '@/features/dashboard/components/UrgentCards'
import type { DashboardSections } from '@/features/dashboard/sections'

/** The dashboard itself: the class card, what can't wait, the rest of the day, the next days. */
export function DashboardOverview({
  plan,
  farExam,
  holiday,
  now,
  onOpen,
}: {
  plan: DashboardSections
  /** Shown when the next few days are empty. */
  farExam: Occurrence | undefined
  /** Today's holiday, by name. */
  holiday: string | undefined
  now: { date: string; minutes: number }
  onOpen: (occurrence: Occurrence, exam?: Occurrence) => void
}) {
  const { dayList } = plan
  const cardClass = plan.current ?? plan.next ?? plan.upcomingClass
  const upcoming = plan.upcoming.length > 0 || !farExam ? plan.upcoming : [farExam]
  return (
    <div className="grid gap-8 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-12">
      <div className="min-w-0">
        <NowNext
          current={plan.current}
          next={plan.next}
          upcoming={plan.upcomingClass}
          exam={plan.cardExam}
          nowMinutes={now.minutes}
          today={now.date}
          rest={{
            title: plan.hadClasses
              ? 'Done for today'
              : (holiday ?? (plan.upcomingClass ? 'No classes today' : 'No upcoming classes')),
            hadClasses: plan.hadClasses,
          }}
          onOpen={(o) => {
            onOpen(o, plan.cardExam)
          }}
        />
        {plan.urgent.length > 0 && (
          <div className="mt-3">
            <UrgentCards
              groups={plan.urgent}
              color={cardClass?.course?.color ?? 'indigo'}
              today={now.date}
              onOpen={onOpen}
            />
          </div>
        )}
        {dayList && (
          <div className="mt-8">
            <FoldingList
              key={dayList.title}
              list="day"
              title={dayList.title}
              count={dayList.count}
              rows={dayList.items.map((o) => {
                const exam = dayList.examFor.get(o.key)
                return {
                  key: o.key,
                  node: (
                    <DashboardRow
                      occurrence={o}
                      exam={exam}
                      onClick={() => {
                        onOpen(o, exam)
                      }}
                    />
                  ),
                }
              })}
            />
          </div>
        )}
      </div>

      {upcoming.length > 0 && (
        <aside className="min-w-0">
          <FoldingList
            list="upcoming"
            title="Upcoming"
            count={plan.upcoming.length > 0 ? plan.upcomingCount : upcoming.length}
            rows={upcoming.map((o) => ({
              key: o.key,
              node: (
                <DashboardRow
                  occurrence={o}
                  today={now.date}
                  onClick={() => {
                    onOpen(o)
                  }}
                />
              ),
            }))}
          />
        </aside>
      )}
    </div>
  )
}
