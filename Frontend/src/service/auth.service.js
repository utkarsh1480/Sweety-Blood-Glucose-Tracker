import app from './app.js'

export async function register(user) {
  const response = await app.post('/auth/register', user)
  return response.data
}

export async function login(credentials) {
  const response = await app.post('/auth/login', credentials)
  return response.data
}

export async function logout() {
  const response = await app.post('/auth/logout')
  return response.data
}

export async function getMe() {
  const response = await app.get('/auth/getMe')
  return response.data
}
