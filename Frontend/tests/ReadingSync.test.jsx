import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Logbook from '@/pages/Logbook'
import Dashboard from '@/pages/Dashboard'
import RecentReadings from '@/components/readings/RecentReadings'
import { getReadings, updateReading, deleteReading } from '@/service/reading.service'
import { getReports } from '@/service/report.service'

vi.mock('@/service/reading.service', () => ({
  getReadings: vi.fn(),
  updateReading: vi.fn(),
  deleteReading: vi.fn(),
}))
vi.mock('@/service/report.service', () => ({ getReports: vi.fn() }))
vi.mock('@/components/dashboard/GlucoseTrend', () => ({ default: () => null }))

const original = {
  id: 'r1', date: '2024-02-29', slot: 'MORNING_FASTING', value: 140,
  updatedAt: '2024-02-29T09:00:00.000Z',
}
const latest = { ...original, value: 151, updatedAt: '2024-02-29T09:05:00.000Z' }
const conflict = { response: { data: { code: 'READING_CONFLICT', message: 'Review the latest reading.' } } }

beforeEach(() => {
  vi.resetAllMocks()
  getReadings.mockResolvedValue({ data: { readings: [original] } })
})

async function editReading() {
  const user = userEvent.setup()
  render(<MemoryRouter><Logbook /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: /Edit Morning/ }))
  return user
}

it('sends just the changed slot and the original version', async () => {
  const user = await editReading()
  const updated = { ...latest, slot: 'AFTER_LUNCH', value: 140 }
  updateReading.mockResolvedValue({ data: { reading: updated } })
  getReadings.mockResolvedValue({ data: { readings: [updated] } })
  await user.selectOptions(screen.getByLabelText('Time slot'), 'AFTER_LUNCH')
  await user.click(screen.getByText('Save changes'))
  expect(updateReading).toHaveBeenCalledWith(original.id, { slot: 'AFTER_LUNCH' }, original.updatedAt)
  expect(await screen.findByRole('button', { name: /Edit After lunch/ })).toBeInTheDocument()
})

it('skips a PATCH when the form is unchanged', async () => {
  const user = await editReading()
  await user.click(screen.getByText('Save changes'))
  expect(updateReading).not.toHaveBeenCalled()
})

it('keeps an open draft on focus, then refreshes after a rejected edit', async () => {
  const user = await editReading()
  updateReading.mockRejectedValue(conflict)
  getReadings.mockResolvedValue({ data: { readings: [latest] } })
  await user.selectOptions(screen.getByLabelText('Time slot'), 'AFTER_LUNCH')
  fireEvent.focus(window)
  expect(screen.getByLabelText('Time slot')).toHaveValue('AFTER_LUNCH')
  await user.click(screen.getByText('Save changes'))
  expect(updateReading).toHaveBeenCalledWith(original.id, { slot: 'AFTER_LUNCH' }, original.updatedAt)
  expect(await screen.findByRole('alert')).toHaveTextContent('Review the latest reading.')
  expect(await screen.findByText('151')).toBeInTheDocument()
  expect(updateReading).toHaveBeenCalledTimes(1)
})

it('does not retry a stale delete with the new timestamp', async () => {
  const user = await editReading()
  deleteReading.mockRejectedValue(conflict)
  getReadings.mockResolvedValue({ data: { readings: [latest] } })
  await user.click(screen.getByText('Delete'))
  await user.click(screen.getByText('Delete reading'))
  expect(deleteReading).toHaveBeenCalledWith(original.id, original.updatedAt)
  expect(await screen.findByText('151')).toBeInTheDocument()
  expect(deleteReading).toHaveBeenCalledTimes(1)
})

it('preserves the Logbook filters on focus', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><Logbook /></MemoryRouter>)
  await screen.findByText('140')
  const month = screen.getByLabelText('Filter by month')
  const slot = screen.getByLabelText('Filter by time slot')
  await user.selectOptions(month, '2024-02')
  await user.selectOptions(slot, original.slot)
  getReadings.mockResolvedValue({ data: { readings: [latest] } })
  fireEvent.focus(window)
  expect(await screen.findByText('151')).toBeInTheDocument()
  expect(month).toHaveValue('2024-02')
  expect(slot).toHaveValue(original.slot)
})

it('refreshes the selected Dashboard date on focus', async () => {
  const empty = { startDate: original.date, endDate: original.date, count: 0 }
  function report(row) {
    return { data: {
      daily: { date: row.date, count: 1, average: row.value, lowest: row.value, highest: row.value, readings: [row] },
      monthToDate: empty, previousMonth: empty,
    } }
  }
  getReports.mockResolvedValueOnce(report(original)).mockResolvedValue(report(latest))
  render(<MemoryRouter initialEntries={['/dashboard?date=2024-02-29']}><Dashboard /></MemoryRouter>)
  await screen.findByRole('button', { name: /Edit Morning.*140 mg/ })
  fireEvent.focus(window)
  expect(await screen.findByRole('button', { name: /Edit Morning.*151 mg/ })).toBeInTheDocument()
  expect(getReports).toHaveBeenLastCalledWith(original.date)
})

it('removes deleted readings from Recent Readings after focus', async () => {
  render(<MemoryRouter><RecentReadings /></MemoryRouter>)
  await screen.findByText('140')
  getReadings.mockResolvedValue({ data: { readings: [] } })
  fireEvent.focus(window)
  await waitFor(() => expect(screen.queryByText('140')).not.toBeInTheDocument())
  expect(screen.getByText('No readings yet. Your first reading will appear here.')).toBeInTheDocument()
})
