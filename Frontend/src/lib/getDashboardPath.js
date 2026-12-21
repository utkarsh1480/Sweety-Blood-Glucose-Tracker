export function getDashboardPath(role) {
  if (role === 'DOCTOR') return '/doctor/dashboard'
  if (role === 'PATIENT') return '/dashboard'
  return '/login'
}
