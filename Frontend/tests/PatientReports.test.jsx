import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import PatientReports from '@/pages/doctor/PatientReports'
import PatientList from '@/components/doctors/PatientList'
import Reports from '@/pages/Reports'
import { getMyPatients, getPatientReports } from '@/service/doctorPatient.service'
import { getToday } from '@/lib/readingDates'
import { getReports } from '@/service/report.service'
import { getReadings } from '@/service/reading.service'

vi.mock('@/service/doctorPatient.service', () => ({
  getMyPatients: vi.fn(),
  getPatientReports: vi.fn(),
}))
vi.mock('@/service/report.service', () => ({ getReports: vi.fn() }))
vi.mock('@/service/reading.service', () => ({ getReadings: vi.fn() }))
vi.mock('@/components/reports/MonthlyChart', () => ({ default: () => <div>Monthly chart</div> }))
vi.mock('@/components/reports/ReportCalendar', () => ({ default: () => <div>Calendar</div> }))

const patient = { id: 'p1', name: 'Priya Singh' }
const reportUrl = '/doctor/patients/p1/reports?date=2024-02-29'

function sampleReport(date, empty = false) {
  const stats = { count: 1, highest: 110, lowest: 110, average: 110 }
  const readings = [{ id: 'r1', slot: 'AFTER_LUNCH', value: 110 }]
  return {
    data: {
      daily: empty ? { date, count: 0, readings: [] } : { date, ...stats, readings },
      monthToDate: { ...stats, startDate: '2024-02-01', endDate: date },
      previousMonth: { count: 0, startDate: '2024-01-01', endDate: '2024-01-31' },
    },
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  getMyPatients.mockResolvedValue({ data: { patients: [patient] } })
  getPatientReports.mockImplementation(async (id, date) => sampleReport(date))
})

function openPage(path = reportUrl) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/doctor/patients" element={<PatientList patients={[patient]} />} />
        <Route path="/doctor/patients/:patientId/reports" element={<PatientReports />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </MemoryRouter>
  )
  return userEvent.setup()
}

it('opens the assigned patient from the list and returns to My Patients', async () => {
  const user = openPage('/doctor/patients')
  await user.click(screen.getByRole('link', { name: 'View report for Priya Singh' }))
  await screen.findByText('Report summary')
  expect(getPatientReports).toHaveBeenCalledWith('p1', getToday())
  await user.click(screen.getByText('My Patients'))
  expect(screen.getByText('Assigned patients')).toBeInTheDocument()
})

it('shows three periods and daily slots with no patient actions', async () => {
  openPage()
  expect(await screen.findByRole('heading', { name: patient.name })).toBeInTheDocument()
  for (const text of ['Daily', 'Month to date', 'Previous month', 'After lunch']) {
    expect(screen.getByText(text)).toBeInTheDocument()
  }
  expect(screen.getAllByText('Not logged')).toHaveLength(3)
  expect(screen.getAllByText('110.0')).toHaveLength(2)
  expect(screen.queryByRole('button', { name: /add|edit|delete|actions/i })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /logbook|view reports/i })).not.toBeInTheDocument()
  expect(getReports).not.toHaveBeenCalled()
  expect(getReadings).not.toHaveBeenCalled()
})

it('changes the report date and handles a day without readings', async () => {
  const user = openPage()
  await screen.findByText('Daily readings')
  getPatientReports.mockResolvedValueOnce(sampleReport('2024-02-28', true))
  await user.click(screen.getByLabelText('Previous day'))
  expect(await screen.findByText(/No readings logged/)).toBeInTheDocument()
  expect(getPatientReports).toHaveBeenLastCalledWith('p1', '2024-02-28')
  expect(getMyPatients).toHaveBeenCalledTimes(1)
  fireEvent.change(screen.getByLabelText('Report date'), { target: { value: '2024-02-26' } })
  await screen.findByText('After lunch')
  expect(getPatientReports).toHaveBeenLastCalledWith('p1', '2024-02-26')
})

it('uses today for invalid dates and prevents advancing into the future', async () => {
  openPage('/doctor/patients/p1/reports?date=9999-01-01')
  await screen.findByText('Report summary')
  expect(screen.getByLabelText('Next day')).toBeDisabled()
  expect(getPatientReports).toHaveBeenCalledWith('p1', getToday())
})

it('clears earlier results when the refreshed request is forbidden', async () => {
  openPage()
  await screen.findByText('After lunch')
  getPatientReports.mockRejectedValue({ response: { status: 403, data: { message: 'Access denied.' } } })
  fireEvent.focus(window)
  expect(await screen.findByRole('alert')).toHaveTextContent('Access denied.')
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(screen.queryByText(patient.name)).not.toBeInTheDocument()
})

it('does not show readings for a missing assignment', async () => {
  getMyPatients.mockResolvedValue({ data: { patients: [] } })
  openPage()
  expect(await screen.findByRole('alert')).toHaveTextContent('no longer')
  expect(screen.queryByText('After lunch')).not.toBeInTheDocument()
})

it('retries failed requests', async () => {
  getPatientReports.mockRejectedValueOnce(new Error('Offline'))
  const user = openPage()
  await user.click(await screen.findByText('Try again'))
  expect(await screen.findByText('Report summary')).toBeInTheDocument()
})

it('keeps the patient logbook link, chart, calendar and report controls', async () => {
  getReadings.mockResolvedValue({ data: { readings: [] } })
  getReports.mockResolvedValue(sampleReport('2024-02-29'))
  openPage('/reports?date=2024-02-29')
  expect(await screen.findByText('Open logbook')).toHaveAttribute('href', '/logbook')
  expect(screen.getByText('Monthly chart')).toBeInTheDocument()
  expect(screen.getByText('Calendar')).toBeInTheDocument()
  expect(screen.getByLabelText('Report date')).toHaveValue('2024-02-29')
  expect(getPatientReports).not.toHaveBeenCalled()
})
