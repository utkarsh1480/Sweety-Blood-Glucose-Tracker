import { useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import ReadingMenu from './ReadingMenu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { slots } from '@/data/readingSlots'
import { updateReading, deleteReading } from '@/service/reading.service'

function ReadingEditor({ reading, label, onUpdate, onDelete, onEditorChange, showUnit = false }) {
  const [today, setToday] = useState('')
  const [original, setOriginal] = useState(reading)
  const [action, setAction] = useState(null)
  const confirmDelete = action === 'delete'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function changeAction(nextAction) {
    if (busy) return
    if (!action && nextAction) setOriginal(reading)
    onEditorChange(nextAction !== null)
    if (nextAction === 'edit') setToday(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }))
    setAction(nextAction)
    setError('')
  }

  function handleError(err, fallback) {
    const problem = err.response?.data
    if (problem?.code === 'READING_CONFLICT' || problem?.code === 'READING_NOT_FOUND') {
      setAction(null)
      onEditorChange(false, problem.message)
      return
    }
    setError(problem?.message || fallback)
  }

  async function handleSave(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = form.get('value').trim()

    if (!value) return setError('Please enter a glucose value.')
    if (!/^\d+$/.test(value) || Number(value) < 40 || Number(value) > 600) {
      return setError('Enter a whole number between 40 and 600 mg/dL.')
    }

    // Compare against the version the user saw when they opened the dialog.
    const changes = {}
    if (form.get('date') !== original.date) changes.date = form.get('date')
    if (form.get('slot') !== original.slot) changes.slot = form.get('slot')
    if (Number(value) !== original.value) changes.value = Number(value)
    if (Object.keys(changes).length === 0) return changeAction(null)

    setBusy(true)
    setError('')
    try {
      const response = await updateReading(original.id, changes, original.updatedAt)
      setAction(null)
      onEditorChange(false)
      onUpdate(response.data.reading, original)
    } catch (err) {
      handleError(err, 'Could not update this reading. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    setError('')
    try {
      await deleteReading(original.id, original.updatedAt)
      setAction(null)
      onEditorChange(false)
      onDelete(original.id)
    } catch (err) {
      handleError(err, 'Could not delete this reading. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog.Root open={action !== null} onOpenChange={open => changeAction(open ? 'edit' : null)}>
      <span className="inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums">
        <Dialog.Trigger
          aria-label={'Edit ' + label + ' on ' + reading.date + ', ' + reading.value + ' mg/dL'}
          className="cursor-pointer rounded-lg px-1.5 py-2 font-medium text-reading hover:bg-reading-hover hover:underline"
        >
          {reading.value}
        </Dialog.Trigger>
        {showUnit && <span className="text-xs text-muted-foreground sm:text-sm">mg/dL</span>}
        <ReadingMenu
          label={label + ' on ' + reading.date}
          onEdit={() => changeAction('edit')}
          onDelete={() => changeAction('delete')}
        />
      </span>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/35" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 overflow-auto rounded-2xl bg-card p-6 shadow-xl">
          <Dialog.Title className="text-xl font-semibold">{confirmDelete ? 'Delete reading?' : 'Edit reading'}</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-foreground/75">
            {label} · {original.date} · {original.value} mg/dL
          </Dialog.Description>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}

          {confirmDelete && (
            <>
              <p className="mt-5 text-sm">This permanently removes the reading from your logbook.</p>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" disabled={busy} onClick={() => changeAction(null)}>Cancel</Button>
                <Button disabled={busy} className="bg-red-600 text-white hover:bg-red-700" onClick={handleDelete}>
                  {busy ? 'Deleting…' : 'Delete reading'}
                </Button>
              </div>
            </>
          )}

          <form hidden={confirmDelete} onSubmit={handleSave} className="mt-5 space-y-4 text-sm">
            <label className="grid gap-2">Reading date
              <Input type="date" name="date" defaultValue={original.date} required
                max={today} />
            </label>
            <label className="grid gap-2">Time slot
              <select name="slot" defaultValue={original.slot} className="h-10 rounded-lg border px-2">
                {slots.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="grid gap-2">Blood glucose (mg/dL)
              <Input name="value" inputMode="numeric" defaultValue={original.value} />
            </label>
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <Button type="button" variant="ghost" disabled={busy} className="mr-auto text-destructive"
                onClick={() => changeAction('delete')}>
                Delete
              </Button>
              <Button type="button" variant="outline" disabled={busy} onClick={() => changeAction(null)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default ReadingEditor
