import app from './app.js'

// The backend returns all three reports for the selected date (YYYY-MM-DD).
export async function getReports(date) {
  const response = await app.get('/reports', { params: { date } })
  return response.data
}
