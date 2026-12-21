import { useReadingRefresh } from '@/hooks/useReadingRefresh'
import Loader from '@/components/ui/Loader'
import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { slots } from '@/data/readingSlots'
import { getReadings } from '@/service/reading.service'

function RecentReadings({ savedReading }) {
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { refresh } = useReadingRefresh()
  useEffect(() => {
    let cancelled = false

    async function loadReadings() {
      setError('')

      try {
        const response = await getReadings()
        if (!cancelled) setReadings(response.data.readings)
      } catch {
        if (cancelled) return
        setReadings([])
        setError('Could not load recent readings.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadReadings()
    return () => {
      cancelled = true
    }
  }, [savedReading, refresh])

  // The API returns the newest dates first.
  const dates = [...new Set(readings.map(reading => reading.date))].slice(0, 2)

  return (
    <aside className="border-t pt-7 md:border-t-0 md:border-l md:pt-0 md:pl-7 xl:pl-12">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold tracking-tight">Recent readings</h2>
        <Link to="/logbook" className="flex items-center gap-1 text-sm font-medium hover:underline">
          Logbook <ArrowUpRight size={15} />
        </Link>
      </div>

      {loading && <Loader label="Loading recent readings…" />}
      {error && <p className="mt-7 text-sm text-destructive">{error}</p>}
      {!loading && !error && dates.length === 0 && (
        <p className="mt-7 text-sm text-muted-foreground">No readings yet. Your first reading will appear here.</p>
      )}

      {!loading && !error && dates.map((date) => (
        <section key={date} className="mt-7">
          <h3 className="rounded-md bg-muted px-3 py-2 text-sm font-medium">
            {new Date(date).toLocaleDateString('en-GB', {
              weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
            })}
          </h3>
          <ul className="divide-y">
            {slots.map(({ value, label, icon: Icon }) => {
              const reading = readings.find(item => item.date === date && item.slot === value)
              if (!reading) return null

              return (
                <li key={value} className="flex items-center gap-2 px-1 py-3.5 text-sm xl:gap-3 xl:px-3">
                  <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
                  <span className="mr-auto">{label}</span>
                  <span className="font-semibold tabular-nums">
                    {reading.value} <span className="text-xs font-normal text-muted-foreground">mg/dL</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </aside>
  )
}

export default RecentReadings
