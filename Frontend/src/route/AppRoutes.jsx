import Loader from '@/components/ui/Loader'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import Layout from '@/layout/Layout'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import AddReading from '@/pages/AddReading'
import Settings from '@/pages/Settings'

const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Logbook = lazy(() => import('@/pages/Logbook'))
const Reports = lazy(() => import('@/pages/Reports'))

function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/register" element={<Navigate to="/signup" replace />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/logbook" element={<Logbook />} />
            <Route path="/logbook/new" element={<AddReading />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}

export default AppRoutes
