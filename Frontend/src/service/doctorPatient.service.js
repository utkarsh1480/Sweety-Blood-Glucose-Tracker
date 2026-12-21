import app from './app.js'

// Patient actions
export async function getDoctors() {
  const response = await app.get('/doctors')
  return response.data
}

export async function sendRequest(doctorId) {
  const response = await app.post(`/doctors/${doctorId}/requests`)
  return response.data
}

export async function getMyRequests() {
  const response = await app.get('/doctors/requests')
  return response.data
}

// Doctor actions
export async function getPatientRequests() {
  const response = await app.get('/patients/requests')
  return response.data
}

export async function respondToRequest(requestId, status) {
  const response = await app.patch(`/patients/requests/${requestId}`, { status })
  return response.data
}

export async function getMyPatients() {
  const response = await app.get('/patients')
  return response.data
}

export async function getPatientReports(patientId, date) {
  const response = await app.get(`/patients/${patientId}/reports`, { params: { date } })
  return response.data
}
