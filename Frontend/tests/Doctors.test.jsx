import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Doctors from '@/pages/Doctors'
import { getDoctors, sendRequest } from '@/service/doctorPatient.service'

vi.mock('@/service/doctorPatient.service', () => ({
  getDoctors: vi.fn(),
  sendRequest: vi.fn(),
}))

const doctors = [
  { id: '1', name: 'Dr. Rao', status: null },
  { id: '2', name: 'Dr. Patel', status: 'PENDING' },
  { id: '3', name: 'Dr. Sharma', status: 'ACCEPTED' },
  { id: '4', name: 'Dr. Singh', status: 'REJECTED' },
]

beforeEach(() => {
  vi.resetAllMocks()
  getDoctors.mockResolvedValue({ data: { doctors } })
})

it('combines name search with the selected filter', async () => {
  const user = userEvent.setup()
  render(<Doctors />)
  await screen.findByText('Dr. Rao')
  const search = screen.getByRole('searchbox')
  await user.type(search, '  pATeL ')
  expect(screen.getByText('Dr. Patel')).toBeInTheDocument()
  expect(screen.queryByText('Dr. Rao')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Connected' }))
  expect(screen.getByText(/No doctors match/)).toBeInTheDocument()
  await user.clear(search)
  expect(screen.getByText('Dr. Sharma')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Pending' }))
  expect(screen.getByText('Dr. Patel')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Connect' })).not.toBeInTheDocument()
})

it('explains report access and lets the patient cancel', async () => {
  const user = userEvent.setup()
  render(<Doctors />)
  await user.click(await screen.findByRole('button', { name: 'Connect' }))
  const dialog = await screen.findByRole('dialog', { name: /Dr. Rao/ })
  expect(dialog).toHaveTextContent('past and future glucose reports')
  await user.click(within(dialog).getByText('Cancel'))
  expect(sendRequest).not.toHaveBeenCalled()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it.each([['Connect', '1'], ['Request again', '4']])('sends %s for the selected doctor', async (label, id) => {
  const user = userEvent.setup()
  render(<Doctors />)
  await user.click(await screen.findByRole('button', { name: label }))
  const updated = doctors.map(doctor => doctor.id === id ? { ...doctor, status: 'PENDING' } : doctor)
  getDoctors.mockResolvedValue({ data: { doctors: updated } })
  sendRequest.mockResolvedValue({ data: { request: { status: 'PENDING' } } })
  await user.click(screen.getByRole('button', { name: 'Send request' }))
  expect(sendRequest).toHaveBeenCalledWith(id)
  expect(sendRequest).toHaveBeenCalledTimes(1)
  expect(await screen.findByText(/Request sent to/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument()
})

it('keeps the dialog open after a network error', async () => {
  const user = userEvent.setup()
  sendRequest.mockRejectedValue(new Error('Offline'))
  render(<Doctors />)
  await user.click(await screen.findByRole('button', { name: 'Connect' }))
  await user.click(screen.getByText('Send request'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send')
  expect(screen.getByText('Send request')).toBeEnabled()
})

it('refreshes on a conflict rather than offering a duplicate request', async () => {
  const user = userEvent.setup()
  render(<Doctors />)
  await user.click(await screen.findByRole('button', { name: 'Connect' }))
  getDoctors.mockResolvedValue({ data: { doctors: [{ ...doctors[0], status: 'ACCEPTED' }] } })
  sendRequest.mockRejectedValue({ response: { status: 409, data: { message: 'Already connected.' } } })
  await user.click(screen.getByText('Send request'))
  expect(await screen.findByText('Already connected.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Connect' })).not.toBeInTheDocument()
})

it('retries a failed list and handles no doctors', async () => {
  const user = userEvent.setup()
  getDoctors.mockRejectedValueOnce(new Error()).mockResolvedValue({ data: { doctors: [] } })
  render(<Doctors />)
  await user.click(await screen.findByText('Try again'))
  expect(await screen.findByText('No doctors are available yet.')).toBeInTheDocument()
})

it('refreshes a pending request after the window regains focus', async () => {
  getDoctors.mockResolvedValueOnce({ data: { doctors: [doctors[1]] } })
  render(<Doctors />)
  const list = within(await screen.findByRole('list'))
  expect(list.getByText('Pending')).toBeInTheDocument()
  getDoctors.mockResolvedValue({ data: { doctors: [{ ...doctors[1], status: 'ACCEPTED' }] } })
  fireEvent.focus(window)
  expect(await list.findByText('Connected')).toBeInTheDocument()
})
