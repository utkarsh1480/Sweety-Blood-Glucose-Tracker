import { useReadingRefresh } from '@/hooks/useReadingRefresh'
import Loader from '@/components/ui/Loader'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import ReadingHistory from '@/components/logbook/ReadingHistory'
import { getReadings } from '@/service/reading.service'
import { slots } from '@/data/readingSlots'

const daysPerPage = 7

function Logbook() {
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [month, setMonth] = useState('')
  const [slot, setSlot] = useState('')
  const [page, setPage] = useState(1)
  const { refresh, editing, onEditorChange, notice } = useReadingRefresh()

  useEffect(() => {
    if (editing) return
    let cancelled = false

    async function loadReadings() {
      try {
        const response = await getReadings()
        if (cancelled) return
        const latest = response.data.readings
        setReadings(latest)
        setError('')
        setMonth(current => latest.some(item => item.date.startsWith(current)) ? current : '')
      } catch (err) {
        if (cancelled) return
        setReadings([])
        setError(err.response?.data?.message || 'Could not load readings. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadReadings()
    return () => {
      cancelled = true
    }
  }, [refresh, editing])

  function handleUpdate(updated, original) {
    setReadings(current => current.map(item => item.id === updated.id ? updated : item))
    if (month) setMonth(updated.date.slice(0, 7))
    if (slot) setSlot(updated.slot)
    if (updated.date !== original.date || updated.slot !== original.slot) setPage(1)
  }

  function handleDelete(id) {
    const remaining = readings.filter(item => item.id !== id)
    setReadings(remaining)
    if (!remaining.some(item => item.date.startsWith(month))) setMonth('')
  }

  const months = [...new Set(readings.map(item => item.date.slice(0, 7)))].sort().reverse()
  const filtered = readings.filter(item =>
    item.date.startsWith(month) && (!slot || item.slot === slot)
  )


  const byDate = {}
  for (const item of filtered) {
    if (!byDate[item.date]) byDate[item.date] = []
    byDate[item.date].push(item)
  }

  const dates = Object.keys(byDate).sort().reverse()
  const totalPages = Math.max(1, Math.ceil(dates.length / daysPerPage))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * daysPerPage
  const pageDates = dates.slice(start, start + daysPerPage)

  return (
    <>
      <header className="flex items-center justify-between border-b py-6 sm:py-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">Logbook</h1>
        <Link to="/logbook/new" className={buttonVariants({ className: 'h-10 sm:px-4' })}>
          <Plus /> Add reading
        </Link>
      </header>

      <section className="pt-7 sm:pt-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight">Reading history</h2>
            {!loading && !error && (
              <p className="mt-1 text-sm text-muted-foreground">
                {filtered.length} {filtered.length === 1 ? 'reading' : 'readings'} · mg/dL
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <select aria-label="Filter by month" className="h-9 rounded-lg border px-2" value={month}
              onChange={event => {
                setMonth(event.target.value)
                setPage(1)
              }}>
              <option value="">All months</option>
              {months.map(key => (
                <option key={key} value={key}>
                  {new Date(key + '-01').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })}
                </option>
              ))}
            </select>
            <select aria-label="Filter by time slot" className="h-9 rounded-lg border px-2" value={slot}
              onChange={event => {
                setSlot(event.target.value)
                setPage(1)
              }}>
              <option value="">All slots</option>
              {slots.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
        </div>

        {notice && <p role="alert" className="mb-4 rounded-lg bg-muted p-3 text-sm">{notice}</p>}
        {loading && <Loader label="Loading readings…" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!loading && !error && dates.length === 0 && (
          <p className="rounded-lg bg-sidebar p-6 text-center text-sm text-foreground/75">
            {readings.length ? 'No readings match these filters.' : 'No readings yet. Add your first reading to get started.'}
          </p>
        )}

        {dates.length > 0 && (
          <>
            <ReadingHistory dates={pageDates} byDate={byDate} slot={slot} onUpdate={handleUpdate} onDelete={handleDelete} onEditorChange={onEditorChange} />
            <p className="mt-3 text-xs text-muted-foreground">Use the three-dot menu beside a reading to edit or delete it.</p>
            <footer className="flex items-center justify-between gap-2 py-5 text-sm">
              <span className="text-muted-foreground">
                {start + 1}–{start + pageDates.length} of {dates.length} {dates.length === 1 ? 'day' : 'days'}
              </span>
              <div className="flex items-center gap-2">
                <Button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} size="icon" variant="ghost" aria-label="Previous page">
                  <ChevronLeft />
                </Button>
                <span>Page {currentPage} of {totalPages}</span>
                <Button disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} size="icon" variant="ghost" aria-label="Next page">
                  <ChevronRight />
                </Button>
              </div>
            </footer>
          </>
        )}
      </section>
    </>
  )
}

export default Logbook
