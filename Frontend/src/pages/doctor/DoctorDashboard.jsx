import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Inbox, Users } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import Loader from '@/components/ui/Loader'
import PatientList from '@/components/doctors/PatientList'
import RequestList from '@/components/doctors/RequestList'
import { getMyPatients, getPatientRequests, respondToRequest } from '@/service/doctorPatient.service'

const titles = { overview: 'Overview', requests: 'Requests', patients: 'My Patients' }

function DoctorDashboard({ view = 'overview' }) {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(null)
  const [refresh, setRefresh] = useState(0)

  function reload() {
    setRefresh(current => current + 1)
  }

  useEffect(() => {
    window.addEventListener('focus', reload)
    return () => window.removeEventListener('focus', reload)
  }, [])

  useEffect(() => {
    // Wait for the decision to finish before loading fresh lists.
    if (saving) return
    let cancelled = false

    async function loadDashboard() {
      try {
        const [pending, assigned] = await Promise.all([
          view !== 'patients' ? getPatientRequests() : null,
          view !== 'requests' ? getMyPatients() : null,
        ])
        if (cancelled) return
        if (pending) setRequests(pending.data.requests)
        if (assigned) setPatients(assigned.data.patients)
        setError('')
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Could not load patient information.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      cancelled = true
    }
  }, [view, refresh, saving])

  async function handleDecision(request, status) {
    if (saving) return
    setSaving({ id: request.id, status })
    setNotice('')

    try {
      await respondToRequest(request.id, status)
      setRequests(current => current.filter(item => item.id !== request.id))
      if (status === 'ACCEPTED') {
        setPatients(current => [request.patient, ...current])
        setNotice(request.patient.name + ' added to My Patients.')
      } else {
        setNotice('Request from ' + request.patient.name + ' rejected.')
      }
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update the request. Please try again.')
    } finally {
      setSaving(null)
    }
  }

  const overview = view === 'overview'
  return (
    <>
      <header className="border-b py-6 sm:py-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">{titles[view]}</h1>
        {overview && <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">Welcome back, {user.name}</p>}
      </header>

      {loading && <Loader label="Loading patients…" />}
      {notice && <p role="status" className="mt-5 rounded-lg bg-muted px-4 py-3 text-sm wrap-anywhere">{notice}</p>}
      {error && (
        <div role="alert" className="mt-6 flex items-center justify-between gap-3 rounded-xl border p-4 text-sm">
          {error}
          <Button variant="outline" onClick={reload}>Try again</Button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-8 pt-7 sm:space-y-10 sm:pt-10">
          {overview && (
            <div className="grid grid-cols-2 divide-x rounded-xl border">
              <Link to="/doctor/patients" aria-label={'My patients ' + patients.length}
                className="rounded-l-xl p-4 hover:bg-muted/50 sm:p-6">
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users size={17} /> My patients
                </span>
                <strong className="mt-2 block text-3xl font-semibold tabular-nums">{patients.length}</strong>
              </Link>
              <Link to="/doctor/requests" aria-label={'Pending requests ' + requests.length}
                className="rounded-r-xl p-4 hover:bg-muted/50 sm:p-6">
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Inbox size={17} /> Pending requests
                </span>
                <strong className="mt-2 block text-3xl font-semibold tabular-nums">{requests.length}</strong>
              </Link>
            </div>
          )}

          {view !== 'patients' && (
            <section aria-label="Pending requests">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-xl font-semibold tracking-tight sm:text-[22px]">Pending requests</h2>
                {overview && requests.length > 5 && (
                  <Link to="/doctor/requests" className="flex items-center gap-1 text-sm hover:underline">
                    View all <ArrowUpRight size={16} />
                  </Link>
                )}
              </div>
              <RequestList requests={overview ? requests.slice(0, 5) : requests} saving={saving} onDecision={handleDecision} />
            </section>
          )}

          {view !== 'requests' && <PatientList patients={patients} />}
        </div>
      )}
    </>
  )
}

export default DoctorDashboard
