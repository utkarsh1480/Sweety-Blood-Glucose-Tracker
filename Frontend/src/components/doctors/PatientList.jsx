import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { getInitials } from '@/lib/getInitials'

function PatientList({ patients }) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const matches = patients.filter(patient => patient.name.toLowerCase().includes(query))

  return (
    <section aria-label="Assigned patients">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight sm:text-[22px]">Assigned patients</h2>
        {patients.length > 0 && (
          <div className="relative w-full sm:w-72">
            <Search size={16} aria-hidden="true" className="absolute top-3 left-3 text-muted-foreground" />
            <Input type="search" aria-label="Search patients" placeholder="Search by name" className="h-10 pl-10"
              value={search} onChange={event => setSearch(event.target.value)} />
          </div>
        )}
      </div>
      {!matches.length ? (
        <p className="rounded-xl bg-sidebar p-6 text-center text-sm text-muted-foreground">
          {patients.length ? 'No patients match your search.' : 'Patients will appear here when you accept their requests.'}
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {matches.map(patient => (
            <li key={patient.id} className="flex items-center gap-3 px-3 py-4 sm:px-5">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">
                {getInitials(patient.name)}
              </span>
              <span className="min-w-0 font-medium wrap-anywhere">{patient.name}</span>
              <Link to={`/doctor/patients/${patient.id}/reports`}
                aria-label={'View report for ' + patient.name}
                className="ml-auto flex min-h-10 shrink-0 items-center gap-1 rounded-md text-xs font-medium hover:underline sm:text-sm">
                View report <ArrowUpRight size={16} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default PatientList
