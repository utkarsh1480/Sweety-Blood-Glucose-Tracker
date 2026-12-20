import { getToday, validDate } from '@/lib/readingDates'
import { useState } from 'react'
import { slots } from '@/data/readingSlots'
import { createReading } from '@/service/reading.service'
import { ArrowLeft, Check } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import RecentReadings from '@/components/readings/RecentReadings'
import TimeSlots from '@/components/readings/TimeSlots'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function AddReading() {
  const [params] = useSearchParams()
  const fromDashboard = params.get('from') === 'dashboard'

  const [date, setDate] = useState(() => validDate(params.get('date')) || getToday())
  const backTo = fromDashboard ? '/dashboard?date=' + date : '/logbook'
  const initialSlot = slots.find(item => item.value === params.get('slot'))
  const [slot, setSlot] = useState(initialSlot?.value || '')
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [savedReading, setSavedReading] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return

    if (!date) return setError('Please select a reading date.')
    if (date > getToday()) return setError('Date cannot be in the future.')
    if (!slot) return setError('Please select a time slot.')
    if (!value.trim()) return setError('Please enter a glucose value.')
    if (!/^\d+$/.test(value.trim())) return setError('Glucose value must be a whole number.')

    const glucose = Number(value)
    if (glucose < 40 || glucose > 600) {
      return setError('Value must be between 40 and 600 mg/dL.')
    }

    setError('')
    setIsSaving(true)

    try {
      const response = await createReading({ date, slot, value: glucose })
      setSavedReading(response.data.reading)
      setSlot('')
      setValue('')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the reading. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <header className="flex items-center gap-4 border-b py-6 sm:py-7">
        <Link to={backTo} aria-label="Go back" className={buttonVariants({ variant: 'outline', size: 'icon' })}>
          <ArrowLeft />
        </Link>
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">Add reading</h1>
      </header>

      <div className="grid gap-9 py-7 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 sm:py-10 md:grid-cols-[1.15fr_1fr] xl:gap-12">
        <section>
          <h2 className="text-xl font-semibold tracking-tight">Reading details</h2>
          <p className="mt-1 text-sm text-muted-foreground">Log one reading per time slot, up to four per day.</p>

          <form className="mt-8 space-y-7" onSubmit={handleSubmit} noValidate>
            <div className="space-y-2.5">
              <Label htmlFor="date">Reading date</Label>
              <Input
                id="date"
                name="date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                max={getToday()}
                disabled={isSaving}
                className="h-11 px-3"
              />
            </div>

            <TimeSlots slot={slot} onSelect={setSlot} disabled={isSaving} />

            <div className="space-y-2.5">
              <Label htmlFor="value">Blood glucose</Label>
              <div className="relative">
                <Input
                  id="value"
                  name="value"
                  type="text"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  disabled={isSaving}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 120"
                  aria-describedby="value-hint"
                  className="h-12 px-3 pr-20 text-lg tabular-nums md:text-lg"
                />
                <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted-foreground">
                  mg/dL
                </span>
              </div>
              <p id="value-hint" className="text-sm text-muted-foreground">Enter a whole number from 40 to 600.</p>
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {savedReading && !error && !isSaving && !slot && !value && date === savedReading.date && (
              <p role="status" className="text-sm text-green-700 dark:text-green-400">
                Saved {savedReading.value} mg/dL for {savedReading.date}.
              </p>
            )}

            <div className="flex justify-end gap-3 border-t pt-5">
              <Link to={backTo} className={buttonVariants({ variant: 'outline', className: 'h-10 px-5' })}>
                Cancel
              </Link>
              <Button type="submit" disabled={isSaving} className="h-10 px-5">
                <Check /> {isSaving ? 'Saving…' : 'Save reading'}
              </Button>
            </div>
          </form>
        </section>
        <RecentReadings savedReading={savedReading} />
      </div>
    </>
  )
}

export default AddReading
