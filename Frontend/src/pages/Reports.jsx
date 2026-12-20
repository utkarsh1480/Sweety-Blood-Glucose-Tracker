import Loader from '@/components/ui/Loader'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import ReportSummary from '@/components/dashboard/ReportSummary'
import ReportCalendar from '@/components/reports/ReportCalendar'
import MonthlyChart from '@/components/reports/MonthlyChart'
import { Button } from '@/components/ui/button'
import { slots } from '@/data/readingSlots'
import { getToday, validDate, shiftDate } from '@/lib/readingDates'
import { getReadings } from '@/service/reading.service'
import { getReports } from '@/service/report.service'

// Include days without readings so the chart and calendar keep their correct dates.
function buildMonth(date, readings) {
  const month = date.slice(0, 7)
  const lastDay = new Date(month + '-01')
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0)

  const byDate = {}
  for (const reading of readings) {
    if (!reading.date.startsWith(month)) continue
    if (!byDate[reading.date]) byDate[reading.date] = []
    byDate[reading.date].push(reading)
  }

  const days = []
  for (let day = 1; day <= lastDay.getUTCDate(); day++) {
    const dayDate = month + '-' + String(day).padStart(2, '0')
    const entries = byDate[dayDate] || []
    const total = entries.reduce((sum, reading) => sum + reading.value, 0)
    const average = entries.length ? Math.round(total * 10 / entries.length) / 10 : null
    days.push({ date: dayDate, readings: entries, average })
  }
  return days
}

function Reports() {
  const [params, setParams] = useSearchParams()
  const today = getToday()
  const date = validDate(params.get('date')) || today
  const cachedReadings = useRef(null)
  const [readings, setReadings] = useState(null)
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  function changeDate(nextDate) {
    if (validDate(nextDate)) setParams({ date: nextDate }, { replace: true })
  }

  function refreshReports() {
    cachedReadings.current = null
    setRefresh(current => current + 1)
  }
  useEffect(() => {
    window.addEventListener('focus', refreshReports)
    return () => window.removeEventListener('focus', refreshReports)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadReports() {
      setError('')
      setReports(null)

      try {

        const history = cachedReadings.current ?? getReadings()
        const [historyResponse, reportResponse] = await Promise.all([history, getReports(date)])

       
        if (cancelled) return

        cachedReadings.current = historyResponse
        setReadings(historyResponse.data.readings)
        setReports(reportResponse.data)
      } catch (err) {
        if (cancelled) return
        setReadings(null)
        setError(err.response?.data?.message || 'Could not load reports. Please try again.')
      }
    }

    loadReports()
    return () => {
      cancelled = true
    }
  }, [date, refresh])

  const days = readings ? buildMonth(date, readings) : []
  const trend = days.filter(day => day.date <= date)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b py-6 sm:py-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">Reports</h1>
        <div className="flex items-center rounded-lg border text-xs font-medium shadow-xs sm:text-sm">
          <button onClick={() => changeDate(shiftDate(date, -1))} aria-label="Previous day" className="grid size-8 place-items-center sm:size-10">
            <ChevronLeft size={16} />
          </button>
          <input type="date" aria-label="Report date" value={date} max={today}
            onChange={event => changeDate(event.target.value)} className="h-8 border-x px-1 sm:h-10 sm:px-3" />
          <button disabled={date === today} onClick={() => changeDate(shiftDate(date, 1))}
            aria-label="Next day" className="grid size-8 place-items-center disabled:opacity-30 sm:size-10">
            <ChevronRight size={16} />
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-4 py-6">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" onClick={refreshReports}>Try again</Button>
        </div>
      )}
      {!error && (!reports || !readings) && <Loader label="Loading reports…" />}
      {readings && reports && <MonthlyChart trend={trend} summary={reports.monthToDate} />}
      {reports && (
        <>
          <ReportSummary reports={reports} showLink={false} />
          <section className="mt-8 border-t pt-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight sm:text-[22px]">Daily readings</h2>
              <Link to="/logbook" className="flex items-center gap-1 text-xs font-medium hover:underline sm:text-sm">
                Open logbook <ArrowUpRight size={16} />
              </Link>
            </div>
            {reports.daily.count === 0 ? (
              <p className="text-sm text-muted-foreground">No readings logged for this day yet.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-y-6 md:grid-cols-4">
                {slots.map(({ value, label, icon: Icon }) => {
                  const reading = reports.daily.readings.find(item => item.slot === value)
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
        </>
      )}
      {readings && <ReportCalendar days={days} selectedDate={date} today={today} onSelect={changeDate} />}
    </>
  )
}

export default Reports
