import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { slots } from '@/data/readingSlots'

function DailyReadings({ daily, showLogbook = false }) {
  return (
    <section className="mt-8 border-t pt-7">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight sm:text-[22px]">Daily readings</h2>
        {showLogbook && (
          <Link to="/logbook" className="flex items-center gap-1 text-xs font-medium hover:underline sm:text-sm">
            Open logbook <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
      {daily.count === 0 ? (
        <p className="text-sm text-muted-foreground">No readings logged for this day yet.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-y-6 md:grid-cols-4">
          {slots.map(({ value, label, icon: Icon }) => {
            const reading = daily.readings.find(item => item.slot === value)
            return (
              <li key={value} className="even:border-l even:pl-3 md:not-first:border-l md:not-first:pl-6">
                <div className="flex items-center gap-1.5 text-xs text-foreground/75 sm:text-sm">
                  <Icon size={16} /> {label}
                </div>
                {reading ? (
                  <p className="mt-1 text-xl font-semibold">
                    {reading.value} <span className="text-sm font-normal text-muted-foreground">mg/dL</span>
                  </p>
                ) : <p className="mt-2 text-muted-foreground">Not logged</p>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default DailyReadings
