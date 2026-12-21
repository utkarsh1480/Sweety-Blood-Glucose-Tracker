import { Button } from '@/components/ui/button'
import { getInitials } from '@/lib/getInitials'

function RequestList({ requests, saving, onDecision }) {
  if (!requests.length) {
    return <p className="rounded-xl bg-sidebar p-6 text-center text-sm text-muted-foreground">No pending requests.</p>
  }

  return (
    <ul className="divide-y rounded-xl border">
      {requests.map(request => {
        const patient = request.patient
        const decision = saving?.id === request.id ? saving.status : null
        const date = new Date(request.updatedAt).toLocaleDateString('en-GB', {
          day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
        })

        return (
          <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">
                {getInitials(patient.name)}
              </span>
              <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{patient.name}</p>
                <p className="text-xs text-muted-foreground">Requested {date}</p>
              </div>
            </div>
            <div role="group" aria-label={'Request from ' + patient.name} className="ml-auto flex gap-2">
              <Button variant="outline" size="lg" disabled={!!saving} onClick={() => onDecision(request, 'REJECTED')}>
                {decision === 'REJECTED' ? 'Rejecting…' : 'Reject'}
              </Button>
              <Button size="lg" disabled={!!saving} onClick={() => onDecision(request, 'ACCEPTED')}>
                {decision === 'ACCEPTED' ? 'Accepting…' : 'Accept'}
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default RequestList
