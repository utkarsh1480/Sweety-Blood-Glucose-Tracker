import Loader from '@/components/ui/Loader'
import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getReadings } from '@/service/reading.service'
import { shiftDate, shortDate } from '@/lib/readingDates'

function buildTrend(readings, date, days) {
  const trend = []

  // Use calendar days, including gaps when no readings were logged.
  for (let offset = days - 1; offset >= 0; offset--) {
    const day = shiftDate(date, -offset)
    const entries = readings.filter(item => item.date === day)
    const total = entries.reduce((sum, item) => sum + item.value, 0)
    const average = entries.length ? Math.round(total * 10 / entries.length) / 10 : null
    trend.push({ date: shortDate(day), average })
  }

  return trend
}

function GlucoseTrend({ date, refresh }) {
  const [days, setDays] = useState(7)
  const [readings, setReadings] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadReadings() {
      setError('')
      try {
        const response = await getReadings()
        if (!cancelled) setReadings(response.data.readings)
      } catch (err) {
        if (cancelled) return
        setReadings(null)
        setError(err.response?.data?.message || 'Could not load the glucose trend.')
      }
    }

    loadReadings()
    return () => {
      cancelled = true
    }
  }, [refresh])

  const trend = readings ? buildTrend(readings, date, days) : []
  const hasData = trend.some(day => day.average !== null)

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[22px] font-semibold tracking-tight">Glucose trend</h2>
        <select aria-label="Trend range" value={days} onChange={event => setDays(Number(event.target.value))}
          className="h-9 rounded-lg border px-2 text-xs sm:text-sm">
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Daily average · mg/dL</p>

      {error && <p role="alert" className="mt-5 text-sm text-destructive">{error}</p>}
      {!readings && !error && <Loader label="Loading trend…" />}
      {readings && !hasData && (
        <p className="mt-5 rounded-lg bg-sidebar px-4 py-12 text-center text-sm text-muted-foreground">
          No readings logged during these {days} days.
        </p>
      )}
      {hasData && (
        <div className="mt-5 h-[230px] text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
              <XAxis tick={{ fill: 'var(--muted-foreground)' }} dataKey="date" axisLine={false} tickLine={false} tickMargin={10}
                interval="preserveStartEnd" minTickGap={12} padding={{ left: 12, right: 2 }} />
              <YAxis tick={{ fill: 'var(--muted-foreground)' }} width={36} domain={['auto', 'auto']} allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--popover)', borderColor: 'var(--border)', borderRadius: 8 }}
                formatter={value => [value.toFixed(1) + ' mg/dL', 'Average']} />
              <Line dataKey="average" type="linear" stroke="var(--trend)" strokeWidth={2}
                dot={{ r: 4, fill: 'var(--background)' }} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export default GlucoseTrend
