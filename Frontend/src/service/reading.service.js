import app from './app.js'

export async function createReading(reading) {
  const response = await app.post('/readings', reading)
  return response.data
}

// Omit date to fetch all readings, or pass a date in YYYY-MM-DD format.
export async function getReadings(date) {
  const response = await app.get('/readings', { params: { date } })
  return response.data
}

export async function getReadingById(id) {
  const response = await app.get(`/readings/${id}`)
  return response.data
}

export async function updateReading(id, changes, updatedAt) {
  const response = await app.patch(`/readings/${id}`, { ...changes, updatedAt })
  return response.data
}

export async function deleteReading(id, updatedAt) {
  const response = await app.delete(`/readings/${id}`, { params: { updatedAt } })
  return response.data
}
