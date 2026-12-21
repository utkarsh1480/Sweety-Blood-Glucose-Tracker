import { slots } from '@/data/readingSlots'
import ReadingEditor from './ReadingEditor'

function ReadingHistory({ dates, byDate, slot, onUpdate, onDelete, onEditorChange }) {
  const visibleSlots = slots.filter(item => !slot || item.value === slot)

  return (
    <table className="w-full text-left text-sm tabular-nums max-lg:block">
      <caption className="sr-only">Glucose readings by date and time slot in mg/dL</caption>
      <thead className="bg-muted text-xs max-lg:sr-only xl:text-sm">
        <tr className="*:px-2 *:py-3 *:font-semibold xl:*:px-4">
          <th scope="col" className="rounded-l-md">Date</th>
          {visibleSlots.map(({ value, label, icon: Icon }) => (
            <th key={value} scope="col">
              <div className="flex items-center justify-center gap-1.5">
                <Icon size={16} className="hidden xl:block" /> {label}
              </div>
            </th>
          ))}
          <th scope="col" className="rounded-r-md text-right">Average</th>
        </tr>
      </thead>
      <tbody className="max-lg:block">
        {dates.map(date => {
          const readings = byDate[date]
          const total = readings.reduce((sum, reading) => sum + reading.value, 0)
          const average = total / readings.length

          return (
            <tr key={date} className="border-b max-lg:grid max-lg:grid-cols-4 max-lg:gap-y-3 max-lg:py-4 lg:*:px-2 lg:*:py-3 xl:*:px-4">
              <th scope="row" className="col-span-2 self-center font-semibold">
                {new Date(date).toLocaleDateString('en-GB', {
                  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
                })}
              </th>
              {visibleSlots.map(({ value, label }) => {
                const reading = readings.find(item => item.slot === value)
                return (
                  <td key={value} className={slot ? 'col-span-4 max-lg:flex max-lg:items-center max-lg:justify-between lg:text-center' : 'text-center max-lg:row-start-2'}>
                    <span className="block text-xs text-muted-foreground lg:hidden">{label}</span>
                    {reading ? (
                      <ReadingEditor key={reading.id} reading={reading} label={label} onUpdate={onUpdate} onDelete={onDelete} onEditorChange={onEditorChange} />
                    ) : (
                      <span aria-label="Not logged" className="inline-block py-2 text-neutral-400">—</span>
                    )}
                  </td>
                )
              })}
              <td className="col-span-2 col-start-3 row-start-1 self-center text-right font-semibold">
                <span className="font-normal text-muted-foreground lg:hidden">Avg </span>
                {average.toFixed(1)}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export default ReadingHistory
