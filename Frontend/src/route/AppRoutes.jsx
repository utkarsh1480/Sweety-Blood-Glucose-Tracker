import Loader from '@/components/ui/Loader'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/lib/getDashboardPath'
import ProtectedRoute from './ProtectedRoute'
import Layout from '@/layout/Layout'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import AddReading from '@/pages/AddReading'
import Settings from '@/pages/Settings'

const PatientReports = lazy(() => import('@/pages/doctor/PatientReports'))
const DoctorDashboard = lazy(() => import('@/pages/doctor/DoctorDashboard'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Logbook = lazy(() => import('@/pages/Logbook'))
const Doctors = lazy(() => import('@/pages/Doctors'))
const Reports = lazy(() => import('@/pages/Reports'))

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={getDashboardPath(user.role)} replace />
}

function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/register" element={<Navigate to="/signup" replace />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<HomeRedirect />} />
            <Route element={<ProtectedRoute requiredRole="PATIENT" />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/logbook" element={<Logbook />} />
              <Route path="/logbook/new" element={<AddReading />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/doctors" element={<Doctors />} />
            </Route>

            <Route element={<ProtectedRoute requiredRole="DOCTOR" />}>
              <Route path="/doctor/dashboard" element={<DoctorDashboard key="overview" />} />
              <Route path="/doctor/patients" element={<DoctorDashboard key="patients" view="patients" />} />
              <Route path="/doctor/requests" element={<DoctorDashboard key="requests" view="requests" />} />
              <Route path="/doctor/patients/:patientId/reports" element={<PatientReports />} />
            </Route>

            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}

export default AppRoutes
