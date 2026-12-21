import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import ReadingEditor from '@/components/logbook/ReadingEditor'
import { slots } from '@/data/readingSlots'

function DailyLog({ daily, onChange, onEditorChange }) {
  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-[22px] font-semibold tracking-tight">Daily log</h2>
        <span className="text-sm text-foreground/75">{daily.count} of {slots.length} logged</span>
      </div>

      <ul className="divide-y divide-border border-y">
        {slots.map(({ value, label, icon: Icon }) => {
          const reading = daily.readings.find(item => item.slot === value)
          return (
            <li key={value} className="flex h-16 items-center gap-2 text-sm sm:gap-3 sm:text-base">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <span className="mr-auto font-medium">{label}</span>
              {reading ? (
                <ReadingEditor
                  key={reading.id}
                  onEditorChange={onEditorChange}
                  reading={{ ...reading, date: daily.date }}
                  label={label}
                  showUnit
                  onUpdate={onChange}
                  onDelete={onChange}
                />
              ) : (
                <Link to={'/logbook/new?from=dashboard&date=' + daily.date + '&slot=' + value}
                  aria-label={'Add ' + label + ' reading'} className={buttonVariants({ variant: 'outline' })}>
                  <Plus /> Add
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default DailyLog
