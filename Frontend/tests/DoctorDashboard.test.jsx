import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '@/context/AuthContext'
import DoctorDashboard from '@/pages/doctor/DoctorDashboard'
import { getMyPatients, getPatientRequests, respondToRequest } from '@/service/doctorPatient.service'

vi.mock('@/service/doctorPatient.service', () => ({
  getMyPatients: vi.fn(),
  getPatientRequests: vi.fn(),
  respondToRequest: vi.fn(),
}))

const patient = { id: 'p1', name: 'Sam Rao' }
const request = { id: 'r1', patient, updatedAt: '2025-04-02T09:00:00Z' }
const assigned = { id: 'p2', name: 'Priya Singh' }

beforeEach(() => {
  vi.resetAllMocks()
  getMyPatients.mockResolvedValue({ data: { patients: [assigned] } })
  getPatientRequests.mockResolvedValue({ data: { requests: [request] } })
})

function openDashboard(view) {
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: { name: 'Dr. Sharma', role: 'DOCTOR' } }}>
        <DoctorDashboard view={view} />
      </AuthContext.Provider>
    </MemoryRouter>
  )
  return userEvent.setup()
}

it('shows both counts and filters only the assigned patients', async () => {
  const user = openDashboard()
  expect(await screen.findByRole('link', { name: 'My patients 1' })).toHaveAttribute('href', '/doctor/patients')
  expect(screen.getByRole('link', { name: 'Pending requests 1' })).toHaveAttribute('href', '/doctor/requests')
  await user.type(screen.getByRole('searchbox'), 'RAO')
  expect(screen.getByText('No patients match your search.')).toBeInTheDocument()
  expect(screen.getByText('Sam Rao')).toBeInTheDocument()
  await user.clear(screen.getByRole('searchbox'))
  expect(screen.getByText('Priya Singh')).toBeInTheDocument()
})

it('moves an accepted patient to the assigned list', async () => {
  const user = openDashboard()
  const accept = await screen.findByText('Accept')
  getPatientRequests.mockResolvedValue({ data: { requests: [] } })
  getMyPatients.mockResolvedValue({ data: { patients: [patient, assigned] } })
  await user.click(accept)
  expect(respondToRequest).toHaveBeenCalledWith('r1', 'ACCEPTED')
  expect(await screen.findByText('No pending requests.')).toBeInTheDocument()
  const patients = within(screen.getByRole('region', { name: 'Assigned patients' }))
  expect(patients.getByText('Sam Rao')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'My patients 2' })).toBeInTheDocument()
})

it('rejects without adding the patient', async () => {
  const user = openDashboard()
  const reject = await screen.findByText('Reject')
  getPatientRequests.mockResolvedValue({ data: { requests: [] } })
  await user.click(reject)
  expect(respondToRequest).toHaveBeenCalledWith('r1', 'REJECTED')
  expect(screen.queryByText('Sam Rao')).not.toBeInTheDocument()
  expect(screen.getByText('Priya Singh')).toBeInTheDocument()
})

it('blocks another decision while the first one is saving', async () => {
  respondToRequest.mockReturnValue(new Promise(() => {}))
  const user = openDashboard()
  await user.dblClick(await screen.findByText('Accept'))
  expect(respondToRequest).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Accepting…')).toBeDisabled()
  expect(screen.getByText('Reject')).toBeDisabled()
})

it('keeps a failed request available for retry', async () => {
  respondToRequest.mockRejectedValue(new Error('Offline'))
  const user = openDashboard()
  await user.click(await screen.findByText('Accept'))
  expect(await screen.findByText(/Could not update/)).toBeInTheDocument()
  expect(screen.getByText('Accept')).toBeEnabled()
  expect(screen.getByText('Sam Rao')).toBeInTheDocument()
})

it('reloads a request already handled in another tab', async () => {
  const user = openDashboard()
  const button = await screen.findByText('Reject')
  respondToRequest.mockRejectedValue({ response: { status: 404, data: { message: 'Pending request not found.' } } })
  getPatientRequests.mockResolvedValue({ data: { requests: [] } })
  await user.click(button)
  expect(await screen.findByText('No pending requests.')).toBeInTheDocument()
  expect(screen.getByText('Pending request not found.')).toBeInTheDocument()
})

it('retries after a load failure and refreshes on focus', async () => {
  getMyPatients.mockRejectedValueOnce(new Error('Offline'))
  const user = openDashboard()
  await user.click(await screen.findByText('Try again'))
  await screen.findByText('Priya Singh')
  getMyPatients.mockResolvedValue({ data: { patients: [] } })
  fireEvent.focus(window)
  expect(await screen.findByText(/Patients will appear/)).toBeInTheDocument()
})

it('shows all pending requests on the requests route', async () => {
  const requests = Array.from({ length: 6 }, (_, id) => ({ ...request, id }))
  getPatientRequests.mockResolvedValue({ data: { requests } })
  openDashboard('requests')
  expect(await screen.findAllByText('Accept')).toHaveLength(6)
  expect(getMyPatients).not.toHaveBeenCalled()
})

it('loads only assigned patients on My Patients', async () => {
  openDashboard('patients')
  await screen.findByText('Priya Singh')
  expect(getPatientRequests).not.toHaveBeenCalled()
})
