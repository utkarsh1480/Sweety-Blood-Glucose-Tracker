import axios from 'axios'

const app = axios.create({
  baseURL: '/api',
  withCredentials: true,
})

export default app
