import axios from 'axios'

const TOKEN_KEY = 'munim.accessToken'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
      response.data = body.data
    }
    return response
  },
  (error) => {
    const responseBody = error.response?.data
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('munim.owner')
      window.dispatchEvent(new Event('munim:unauthorized'))
    }
    if (responseBody?.error?.message) error.message = responseBody.error.message
    return Promise.reject(error)
  },
)

export default api
