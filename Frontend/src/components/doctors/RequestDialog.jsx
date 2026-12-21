import { useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Button } from '@/components/ui/button'
import { sendRequest } from '@/service/doctorPatient.service'

function RequestDialog({ doctor, onClose, onFinish }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function handleSend() {
    if (sending) return
    setSending(true)
    setError('')

    try {
      const response = await sendRequest(doctor.id)
      onFinish('Request sent to ' + doctor.name + '.', response.data.request.status)
    } catch (err) {
      const message = err.response?.data?.message || 'Could not send your request. Please try again.'
      // The connection may have changed in another tab.
      if (err.response?.status === 409 || err.response?.status === 404) {
        onFinish(message)
        return
      }
      setError(message)
      setSending(false)
    }
  }

  return (
    <Dialog.Root open onOpenChange={open => {
      if (!open && !sending) onClose()
    }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/35" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 overflow-auto rounded-2xl bg-card p-6 shadow-xl">
          <Dialog.Title className="text-xl font-semibold wrap-anywhere">Connect with {doctor.name}?</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Once they accept, this doctor can view your past and future glucose reports, including individual readings. They cannot edit or delete your readings.
          </Dialog.Description>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" size="lg" disabled={sending} onClick={onClose}>Cancel</Button>
            <Button size="lg" disabled={sending} onClick={handleSend}>
              {sending ? 'Sending…' : 'Send request'}
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default RequestDialog
