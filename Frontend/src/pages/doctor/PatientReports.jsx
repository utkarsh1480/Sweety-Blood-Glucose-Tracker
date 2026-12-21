import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye } from 'lucide-react'
import ReportSummary from '@/components/dashboard/ReportSummary'
import DailyReadings from '@/components/reports/DailyReadings'
import ReportDatePicker from '@/components/reports/ReportDatePicker'
import { Button } from '@/components/ui/button'
import Loader from '@/components/ui/Loader'
import { getToday, validDate } from '@/lib/readingDates'
import { getMyPatients, getPatientReports } from '@/service/doctorPatient.service'

function PatientReports() {
  const { patientId } = useParams()
  // Clear the previous patient's details immediately when the URL changes.
  return <ReportView key={patientId} patientId={patientId} />
}

function ReportView({ patientId }) {
  const [params, setParams] = useSearchParams()
  const date = validDate(params.get('date')) || getToday()
  const cachedPatient = useRef(null)
  const [patient, setPatient] = useState(null)
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  function changeDate(nextDate) {
    if (validDate(nextDate)) setParams({ date: nextDate }, { replace: true })
  }

  function refreshReports() {
    cachedPatient.current = null
    setRefresh(current => current + 1)
  }

  useEffect(() => {
    window.addEventListener('focus', refreshReports)
    return () => window.removeEventListener('focus', refreshReports)
  }, [])

  useEffect(() => {
    let cancelled = false

    // Reuse the patient name when changing dates, but always fetch a fresh report.
    async function findPatient() {
      if (cachedPatient.current) return cachedPatient.current
      const response = await getMyPatients()
      return response.data.patients.find(item => item.id === patientId)
    }

    async function loadReports() {
      setReports(null)
      setError('')

      try {
        // The reports endpoint checks the assignment on every request.
        const [assigned, response] = await Promise.all([
          findPatient(),
          getPatientReports(patientId, date),
        ])
        if (cancelled) return

        if (!assigned) {
          setPatient(null)
          setError('This patient is no longer in your assigned list.')
          return
        }
        cachedPatient.current = assigned
        setPatient(assigned)
        setReports(response.data)
      } catch (err) {
        if (cancelled) return
        cachedPatient.current = null
        setPatient(null)
        setError(err.response?.data?.message || 'Could not load reports. Please try again.')
      }
    }

    loadReports()
    return () => {
      cancelled = true
    }
  }, [patientId, date, refresh])

  return (
    <>
      <header className="py-6 sm:py-7">
        <Link to="/doctor/patients" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={16} /> My Patients
        </Link>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight wrap-anywhere sm:text-[34px]">
              {patient?.name || 'Patient reports'}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Eye size={15} /> Glucose reports · Read only
            </p>
          </div>
          <ReportDatePicker date={date} onChange={changeDate} />
        </div>
      </header>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-4 border-t py-6">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" onClick={refreshReports}>Try again</Button>
        </div>
      ) : reports?.daily.date === date ? (
        <>
          <ReportSummary reports={reports} showLink={false} />
          <DailyReadings daily={reports.daily} />
        </>
      ) : <Loader label="Loading reports…" />}
    </>
  )
}

export default PatientReports
