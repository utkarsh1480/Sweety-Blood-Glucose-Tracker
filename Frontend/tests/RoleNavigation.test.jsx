import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AuthProvider from '@/context/AuthProvider'
import AppRoutes from '@/route/AppRoutes'
import { getMe, login } from '@/service/auth.service'

vi.mock('@/service/auth.service', () => ({ getMe: vi.fn(), login: vi.fn() }))
vi.mock('@/service/doctorPatient.service', () => ({
  getPatientRequests: async () => ({ data: { requests: [] } }),
  getMyPatients: async () => ({ data: { patients: [] } }),
}))
vi.mock('@/pages/Dashboard', () => ({ default: () => <h1>Patient dashboard</h1> }))
vi.mock('@/components/settings/ThemePicker', () => ({ default: () => null }))

function session(role) {
  return { data: { user: { id: '1', name: 'Sam', email: 'sam@example.com', role } } }
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function openPage(path, role) {
  if (role) getMe.mockResolvedValue(session(role))
  else getMe.mockRejectedValue({ response: { status: 401 } })
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  )
}

it.each([
  ['PATIENT', '/dashboard', 'Doctors', 'My Patients'],
  ['DOCTOR', '/doctor/dashboard', 'My Patients', 'Doctors'],
])('redirects %s after login and shows only their navigation', async (role, home, visible, hidden) => {
  const user = userEvent.setup()
  login.mockResolvedValue(session(role))
  openPage('/login')
  await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
  await user.type(screen.getByLabelText('Password'), 'test-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  const overview = await screen.findByRole('link', { name: 'Overview' })
  expect(overview).toHaveAttribute('href', home)
  expect(overview).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: visible })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: hidden })).not.toBeInTheDocument()
})

it.each([
  ['/reports', 'DOCTOR', '/doctor/dashboard'],
  ['/logbook/new', 'DOCTOR', '/doctor/dashboard'],
  ['/doctor/patients/123/reports', 'PATIENT', '/dashboard'],
  ['/doctor/requests', 'PATIENT', '/dashboard'],
  ['/', 'DOCTOR', '/doctor/dashboard'],
])('redirects %s to the correct home after session restore for %s', async (path, role, home) => {
  openPage(path, role)
  const overview = await screen.findByRole('link', { name: 'Overview', current: 'page' })
  expect(overview).toHaveAttribute('href', home)
})

it('redirects a signed-out visitor to login', async () => {
  openPage('/doctor/patients')
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
})

it.each(['DOCTOR', 'PATIENT'])('shares settings with %s', async role => {
  openPage('/settings', role)
  expect(await screen.findByRole('link', { name: 'Settings', current: 'page' })).toBeInTheDocument()
  expect(screen.getByDisplayValue('sam@example.com')).toBeInTheDocument()
})

it('opens the doctor drawer and navigates to requests', async () => {
  const user = userEvent.setup()
  openPage('/doctor/dashboard', 'DOCTOR')
  await user.click(await screen.findByRole('button', { name: 'Open navigation' }))
  const drawer = within(await screen.findByRole('dialog'))
  expect(drawer.queryByRole('link', { name: 'Logbook' })).not.toBeInTheDocument()
  await user.click(drawer.getByRole('link', { name: 'Requests' }))
  expect(await screen.findByRole('heading', { name: 'Requests' })).toBeInTheDocument()
})
