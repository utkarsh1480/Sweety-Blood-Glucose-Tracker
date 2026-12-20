import { Check } from 'lucide-react'
import { slots } from '@/data/readingSlots'

function TimeSlots({ slot, onSelect, disabled }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-3 text-sm font-medium">Time slot</legend>
      <div className="grid grid-cols-2 gap-3">
        {slots.map(({ value, label, icon: Icon }) => (
          <label key={value} className="relative cursor-pointer">
            <input
              type="radio"
              name="slot"
              value={value}
              checked={value === slot}
              onChange={() => onSelect(value)}
              className="peer sr-only"
            />
            <span className="flex flex-col gap-3 rounded-xl border bg-card p-3 text-sm font-medium transition-colors duration-200 hover:bg-sidebar peer-checked:border-blue-600 peer-checked:bg-reading-hover/70 peer-checked:text-reading peer-focus-visible:ring-3 peer-focus-visible:ring-blue-200 motion-reduce:transition-none sm:p-4">
              <Icon size={21} strokeWidth={1.7} aria-hidden="true" />
              {label}
            </span>
            <span className="absolute top-3 right-3 grid size-4 place-items-center rounded-full border border-input bg-card text-transparent transition-colors peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white motion-reduce:transition-none sm:top-4 sm:right-4">
              <Check size={11} strokeWidth={3} aria-hidden="true" />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default TimeSlots
