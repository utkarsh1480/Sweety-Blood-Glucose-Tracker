import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AddReading from '@/pages/AddReading'
import { getToday, shiftDate } from '@/lib/readingDates'
import { createReading, getReadings } from '@/service/reading.service'

// The form saves readings and the Recent readings panel loads them.
vi.mock('@/service/reading.service', () => ({
  createReading: vi.fn(),
  getReadings: vi.fn(),
}))

const reading = { date: '2024-02-29', slot: 'AFTER_LUNCH', value: 120 }

beforeEach(() => {
  vi.resetAllMocks()
  getReadings.mockResolvedValue({ data: { readings: [] } })
})

async function renderForm(url = '/logbook/new?date=2024-02-29') {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[url]}>
      <AddReading />
    </MemoryRouter>
  )

  // Wait for the initial history request before interacting with the form.
  await screen.findByText(/No readings yet/)

  return {
    user,
    date: screen.getByLabelText('Reading date'),
    lunch: screen.getByRole('radio', { name: 'After lunch' }),
    glucose: screen.getByLabelText('Blood glucose'),
    save: screen.getByRole('button', { name: 'Save reading' }),
  }
}

async function submitLunch(form, value = '120') {
  await form.user.click(form.lunch)
  if (value !== '') await form.user.type(form.glucose, value)
  await form.user.click(form.save)
}

describe('Add reading form', () => {
  it('shows the date, all four slots, glucose input and save button', async () => {
    const form = await renderForm('/logbook/new')
    expect(form.date).toHaveValue(getToday())
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(form.glucose).toHaveValue('')
    expect(form.save).toBeEnabled()
    expect(createReading).not.toHaveBeenCalled()
  })

  it('prefills the dashboard date and slot and links back to that day', async () => {
    const form = await renderForm('/logbook/new?from=dashboard&date=2024-03-01&slot=AFTER_LUNCH')
    expect(form.date).toHaveValue('2024-03-01')
    expect(form.lunch).toBeChecked()
    expect(screen.getByRole('link', { name: 'Go back' }))
      .toHaveAttribute('href', '/dashboard?date=2024-03-01')
  })
})

describe('Input validation', () => {
  it('requires a date', async () => {
    const form = await renderForm()
    fireEvent.change(form.date, { target: { value: '' } })
    await submitLunch(form)

    expect(screen.getByRole('alert')).toHaveTextContent('Please select a reading date.')
    expect(createReading).not.toHaveBeenCalled()
  })

  it('rejects tomorrow using the India calendar', async () => {
    const form = await renderForm()
    const tomorrow = shiftDate(getToday(), 1)
    fireEvent.change(form.date, { target: { value: tomorrow } })
    await submitLunch(form)

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.')
    expect(createReading).not.toHaveBeenCalled()
  })

  it('requires a time slot', async () => {
    const { user, glucose, save } = await renderForm()
    await user.type(glucose, '120')
    await user.click(save)

    expect(screen.getByRole('alert')).toHaveTextContent('Please select a time slot.')
    expect(createReading).not.toHaveBeenCalled()
  })

  it.each([
    ['', 'Please enter a glucose value.'],
    ['39', 'Value must be between 40 and 600 mg/dL.'],
    ['601', 'Value must be between 40 and 600 mg/dL.'],
    ['120.5', 'Glucose value must be a whole number.'],
    ['abc', 'Glucose value must be a whole number.'],
  ])('rejects glucose input "%s" before saving', async (input, message) => {
    const form = await renderForm()
    await submitLunch(form, input)

    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(createReading).not.toHaveBeenCalled()
  })
})

describe('Saving a reading', () => {
  it.each([40, 120, 600])('sends %i as a number and confirms the save', async value => {
    const expected = { ...reading, value }
    createReading.mockResolvedValueOnce({ data: { reading: expected } })
    const form = await renderForm()
    await submitLunch(form, String(value))

    expect(createReading).toHaveBeenCalledTimes(1)
    expect(createReading).toHaveBeenCalledWith(expected)
    expect(await screen.findByText(`Saved ${value} mg/dL for 2024-02-29.`)).toBeVisible()
  })

  it('clears the slot and glucose, keeps the date and refreshes recent readings', async () => {
    const form = await renderForm()
    createReading.mockResolvedValueOnce({ data: { reading } })
    getReadings.mockResolvedValueOnce({ data: { readings: [reading] } })
    await submitLunch(form)

    const history = within(screen.getByRole('complementary'))
    expect(await history.findByText('120')).toBeVisible()
    expect(form.glucose).toHaveValue('')
    expect(form.lunch).not.toBeChecked()
    expect(form.date).toHaveValue(reading.date)
  })

  it('disables the form and blocks a second submit while saving', async () => {
    // Keep the request pending until we have checked the loading state.
    const { promise, resolve } = Promise.withResolvers()
    createReading.mockReturnValueOnce(promise)
    const form = await renderForm()
    await submitLunch(form)

    expect(form.save).toBeDisabled()
    expect(form.save).toHaveTextContent('Saving…')
    expect(form.date).toBeDisabled()
    expect(form.glucose).toBeDisabled()
    expect(form.lunch).toBeDisabled()
    fireEvent.submit(form.save.form)
    expect(createReading).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolve({ data: { reading } })
    })
    expect(form.save).toBeEnabled()
    expect(screen.getByText('Saved 120 mg/dL for 2024-02-29.')).toBeVisible()
  })
})

describe('Save errors', () => {
  it.each([
    'You already have an After lunch reading for this date.',
    'You can add only 4 readings per day.',
  ])('shows the server error and preserves input: %s', async message => {
    createReading.mockRejectedValueOnce({ response: { status: 409, data: { message } } })
    const form = await renderForm()
    await submitLunch(form)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(createReading).toHaveBeenCalledTimes(1)
    expect(form.glucose).toHaveValue('120')
    expect(form.lunch).toBeChecked()
    expect(form.save).toBeEnabled()
  })

  it('allows a retry after a network error without retyping the reading', async () => {
    createReading.mockRejectedValueOnce(new Error('Network error'))
    createReading.mockResolvedValueOnce({ data: { reading } })
    const form = await renderForm()
    await submitLunch(form)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save the reading. Please try again.'
    )
    expect(form.save).toBeEnabled()
    await form.user.click(form.save)

    expect(createReading).toHaveBeenCalledTimes(2)
    expect(createReading).toHaveBeenLastCalledWith(reading)
    expect(await screen.findByText('Saved 120 mg/dL for 2024-02-29.')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
