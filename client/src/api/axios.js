import axios from 'axios'

export const tokenKey = 'sweety.accessToken'
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const base = new URL(baseURL, window.location.origin)
const api = axios.create({ baseURL, timeout: 12000, headers: { Accept: 'application/json' } })

// Register once per instance, outside React's render cycle.
api.interceptors.request.use(config => {
  const target = new URL(api.getUri(config), window.location.origin)
  const prefix = base.pathname.replace(/\/$/, '') + '/'
  if (target.origin !== base.origin || !target.pathname.startsWith(prefix)) {
    throw new Error('Unexpected API destination.')
  }
  const token = sessionStorage.getItem(tokenKey)
  if (token && !config.publicRequest) config.headers.Authorization = 'Bearer ' + token
  return config
})

api.interceptors.response.use(response => response, error => {
  const token = sessionStorage.getItem(tokenKey)
  const { response, config } = error
  if (response?.status === 401 && token && config?.headers.Authorization === 'Bearer ' + token) {
    window.dispatchEvent(new Event('sweety:session-expired'))
  }
  return Promise.reject(error)
})

export function requestError(error) {
  if (!error.response) {
    return { message: 'Unable to connect. Check your connection and try again.' }
  }
  const { status, data } = error.response
  if ([400, 401, 404, 409].includes(status) && typeof data?.message === 'string') {
    return { message: data.message, errors: data.errors }
  }
  return { message: 'Something went wrong. Please try again shortly.' }
}

export default api
