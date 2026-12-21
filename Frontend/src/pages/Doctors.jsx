import { useEffect, useState } from 'react'
import { Check, Clock3, Search, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Loader from '@/components/ui/Loader'
import RequestDialog from '@/components/doctors/RequestDialog'
import { getInitials } from '@/lib/getInitials'
import { getDoctors } from '@/service/doctorPatient.service'

const filters = [
  { label: 'All doctors', status: 'ALL' },
  { label: 'Connected', status: 'ACCEPTED' },
  { label: 'Pending', status: 'PENDING' },
]

function Doctors() {
  const [doctors, setDoctors] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refresh, setRefresh] = useState(0)

  function refreshDoctors() {
    setRefresh(current => current + 1)
  }

  useEffect(() => {
    window.addEventListener('focus', refreshDoctors)
    return () => window.removeEventListener('focus', refreshDoctors)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadDoctors() {
      try {
        const response = await getDoctors()
        if (cancelled) return
        setDoctors(response.data.doctors)
        setError('')
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Could not load doctors.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDoctors()
    return () => {
      cancelled = true
    }
  }, [refresh])

  function finishRequest(message, status) {
    if (status) {
      setDoctors(current => current.map(doctor =>
        doctor.id === selected.id ? { ...doctor, status } : doctor
      ))
    }
    setSelected(null)
    setNotice(message)
    refreshDoctors()
  }

  const query = search.trim().toLowerCase()
  const visibleDoctors = doctors.filter(doctor => {
    const matchesName = doctor.name.toLowerCase().includes(query)
    const matchesStatus = filter === 'ALL' || doctor.status === filter
    return matchesName && matchesStatus
  })

  return (
    <>
      <header className="border-b py-6 sm:py-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">Doctors</h1>
        <p className="mt-1 text-sm text-muted-foreground">Connect with a doctor to share your glucose reports.</p>
      </header>

      <section aria-label="Doctor directory" className="pt-7 sm:pt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Filter doctors">
            {filters.map(item => (
              <Button key={item.status} variant="ghost" aria-pressed={filter === item.status}
                className="px-2 text-xs text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm sm:px-3 sm:text-sm"
                onClick={() => setFilter(item.status)}>
                {item.label}
              </Button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search aria-hidden="true" size={16} className="absolute top-3 left-3 text-muted-foreground" />
            <Input type="search" aria-label="Search doctors" placeholder="Search by name" className="h-10 pl-10"
              value={search} onChange={event => setSearch(event.target.value)} />
          </div>
        </div>

        {loading && <Loader label="Loading doctors…" />}
        {notice && <p role="status" className="mb-4 text-sm">{notice}</p>}
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border p-4 text-sm">
            {error}
            <Button variant="outline" onClick={refreshDoctors}>Try again</Button>
          </div>
        )}
        {!loading && !error && visibleDoctors.length === 0 && (
          <div className="rounded-xl bg-sidebar p-8 text-center text-sm text-muted-foreground">
            {doctors.length === 0 ? 'No doctors are available yet.' : 'No doctors match your search or filter.'}
          </div>
        )}
        {!error && visibleDoctors.length > 0 && (
          <ul className="divide-y rounded-xl border">
            {visibleDoctors.map(doctor => (
              <li key={doctor.id} className="flex items-center justify-between gap-3 px-3 py-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">
                    {getInitials(doctor.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium wrap-anywhere">{doctor.name}</p>
                    {doctor.status === 'REJECTED' && <p className="text-xs text-muted-foreground">Request declined</p>}
                  </div>
                </div>
                {doctor.status === 'ACCEPTED' && (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    <Check size={16} /> Connected
                  </span>
                )}
                {doctor.status === 'PENDING' && (
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock3 size={15} /> Pending
                  </span>
                )}
                {(doctor.status === null || doctor.status === 'REJECTED') && (
                  <Button variant="outline" size="lg" onClick={() => {
                    setNotice('')
                    setSelected(doctor)
                  }}>
                    <UserPlus /> {doctor.status === 'REJECTED' ? 'Request again' : 'Connect'}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <RequestDialog doctor={selected} onClose={() => setSelected(null)} onFinish={finishRequest} />
      )}
    </>
  )
}

export default Doctors
