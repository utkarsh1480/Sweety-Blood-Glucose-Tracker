import { Dialog } from '@base-ui/react/dialog'
import { CalendarDays, X } from 'lucide-react'
import { slots } from '@/data/readingSlots'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function DailyReport({ title, day }) {
  const values = day.readings.map(reading => reading.value)

  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/35 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
      <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-2xl bg-card p-5 shadow-xl outline-none transition duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none sm:p-7">
        <Dialog.Close aria-label="Close report" className="absolute top-4 right-4 cursor-pointer rounded-lg p-2 hover:bg-muted">
          <X size={18} />
        </Dialog.Close>
        <Dialog.Title className="text-xl font-semibold tracking-tight">{title}</Dialog.Title>
        <Dialog.Description className="mt-1 text-sm text-muted-foreground">
          Daily report · {values.length} of 4 readings
        </Dialog.Description>

        {values.length === 0 ? (
          <p className="mt-6 rounded-lg bg-sidebar p-5 text-center text-sm">No readings logged for this day yet.</p>
        ) : (
          <>
            <dl className="my-6 grid grid-cols-3 divide-x rounded-xl bg-sidebar py-4 text-center text-xs text-foreground/75">
              <div>
                <dt>Average</dt>
                <dd className="mt-1 text-xl font-semibold text-reading">
                  {day.average.toFixed(1)}
                </dd>
              </div>
              <div>
                <dt>Lowest</dt>
                <dd className="mt-1 text-xl font-semibold text-foreground">{Math.min(...values)}</dd>
              </div>
              <div>
                <dt>Highest</dt>
                <dd className="mt-1 text-xl font-semibold text-foreground">{Math.max(...values)}</dd>
              </div>
            </dl>
            <div className="mb-2 flex justify-between text-sm text-muted-foreground">
              <span>Time slot</span><span>Glucose (mg/dL)</span>
            </div>
            <dl className="text-sm">
              {slots.map(({ value, label }) => {
                const reading = day.readings.find(item => item.slot === value)
                return (
                  <div key={value} className="flex justify-between border-t py-3 last:pb-0">
                    <dt>{label}</dt>
                    <dd className={reading ? 'font-semibold' : 'text-muted-foreground'}>
                      {reading?.value ?? 'Not logged'}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </>
        )}
      </Dialog.Popup>
    </Dialog.Portal>
  )
}

function ReportCalendar({ days, selectedDate, today, onSelect }) {
  const firstDay = new Date(days[0].date)
  const firstWeekday = firstDay.getUTCDay()
  const month = firstDay.toLocaleDateString('en-GB', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  })

  return (
    <section className="mt-8 border-t pt-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight sm:text-[22px]">
          <CalendarDays size={20} /> {month}
        </h2>
        <p className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
          <span className="size-2 rounded-full bg-blue-600" /> Daily average · mg/dL
        </p>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border">
        {weekdays.map(day => (
          <div key={day} className="bg-sidebar py-3 text-center text-xs font-medium text-foreground/75">{day}</div>
        ))}
        {firstWeekday > 0 && <div style={{ gridColumn: 'span ' + firstWeekday }} className="bg-sidebar" />}
        {days.map((day, index) => {
          const title = (index + 1) + ' ' + month
          return (
            <Dialog.Root key={day.date}>
              <Dialog.Trigger
                aria-label={'View report for ' + title}
                aria-pressed={day.date === selectedDate}
                disabled={day.date > today}
                onClick={() => onSelect(day.date)}
                className="flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 bg-card text-xs transition-colors hover:bg-reading-hover focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-blue-600 aria-pressed:bg-reading-hover aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-blue-600 disabled:cursor-default disabled:bg-sidebar disabled:text-neutral-400 sm:min-h-20 sm:text-sm"
              >
                <span className="font-medium">{index + 1}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground sm:text-sm">
                  {day.average !== null && <span className="hidden size-1.5 rounded-full bg-blue-600 sm:block" />}
                  {day.average ?? '–'}
                </span>
              </Dialog.Trigger>
              <DailyReport title={title} day={day} />
            </Dialog.Root>
          )
        })}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Select a date to view its daily report.</p>
    </section>
  )
}

export default ReportCalendar
