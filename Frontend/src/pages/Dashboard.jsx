import { useReadingRefresh } from '@/hooks/useReadingRefresh'
import Loader from '@/components/ui/Loader'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import DailyLog from '@/components/dashboard/DailyLog'
import GlucoseTrend from '@/components/dashboard/GlucoseTrend'
import ReportSummary from '@/components/dashboard/ReportSummary'
import { getReports } from '@/service/report.service'
import { getToday, validDate, shiftDate } from '@/lib/readingDates'

function Dashboard() {
  const [params, setParams] = useSearchParams()
  const today = getToday()
  const date = validDate(params.get('date')) || today
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')
  const { refresh, reload, editing, onEditorChange, notice } = useReadingRefresh()

  function changeDate(nextDate) {
    if (validDate(nextDate)) setParams({ date: nextDate }, { replace: true })
  }

  useEffect(() => {
    if (editing) return
    let cancelled = false

    async function loadReports() {
      setReports(current => current?.daily.date === date ? current : null)
      setError('')
      try {
        const response = await getReports(date)
        if (!cancelled) setReports(response.data)
      } catch (err) {
        if (cancelled) return
        setReports(null)
        setError(err.response?.data?.message || 'Could not load the dashboard.')
      }
    }

    loadReports()
    return () => {
      cancelled = true
    }
  }, [date, refresh, editing])

  return (
    <div className="-mx-1 min-[360px]:mx-1 sm:mx-0">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b py-6 sm:py-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">Overview</h1>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:gap-4">
          <div className="flex items-center rounded-lg border text-xs font-medium shadow-xs sm:text-sm">
            <button onClick={() => changeDate(shiftDate(date, -1))} aria-label="Previous day" className="grid size-8 place-items-center sm:size-10">
              <ChevronLeft size={16} />
            </button>
            <input type="date" aria-label="Dashboard date" value={date} max={today}
              onChange={event => changeDate(event.target.value)} className="h-8 border-x px-1 sm:h-10 sm:px-3" />
            <button disabled={date === today} onClick={() => changeDate(shiftDate(date, 1))} aria-label="Next day" className="grid size-8 place-items-center disabled:opacity-30 sm:size-10">
              <ChevronRight size={16} />
            </button>
          </div>
          <Link to={'/logbook/new?from=dashboard&date=' + date} className={buttonVariants({ className: 'h-9 px-2 text-xs sm:h-10 sm:px-4 sm:text-sm' })}>
            <Plus /> Add reading
          </Link>
        </div>
      </header>
      {notice && <p role="alert" className="mt-4 rounded-lg bg-muted p-3 text-sm">{notice}</p>}

      <div className="grid gap-8 py-8 sm:py-10 md:grid-cols-2 md:gap-0">
        <div className="md:border-r md:pr-6 xl:pr-10">
          {error && (
            <div role="alert">
              <p className="mb-3 text-sm text-destructive">{error}</p>
              <Button variant="outline" onClick={reload}>Try again</Button>
            </div>
          )}
          {!reports && !error && <Loader label="Loading readings…" />}
          {reports && <DailyLog daily={reports.daily} onChange={reload} onEditorChange={onEditorChange} />}
        </div>
        <div className="min-w-0 md:pl-6 xl:pl-10">
          <GlucoseTrend date={date} refresh={refresh} />
        </div>
      </div>

      {reports && <ReportSummary reports={reports} />}
    </div>
  )
}

export default Dashboard
