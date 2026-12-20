import Loader from '@/components/ui/Loader'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  // Wait for getMe() before deciding whether to redirect.
  if (loading) {
    return <Loader label="Checking your session…" />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
