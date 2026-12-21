import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getToday, shiftDate } from '@/lib/readingDates'

function ReportDatePicker({ date, onChange }) {
  const today = getToday()

  return (
    <div className="flex items-center rounded-lg border text-xs font-medium shadow-xs sm:text-sm">
      <button onClick={() => onChange(shiftDate(date, -1))} aria-label="Previous day" className="grid size-8 place-items-center sm:size-10">
        <ChevronLeft size={16} />
      </button>
      <input type="date" aria-label="Report date" value={date} max={today}
        onChange={event => onChange(event.target.value)} className="h-8 border-x px-1 sm:h-10 sm:px-3" />
      <button disabled={date === today} onClick={() => onChange(shiftDate(date, 1))}
        aria-label="Next day" className="grid size-8 place-items-center disabled:opacity-30 sm:size-10">
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

export default ReportDatePicker
