import api from './axios.js'

export async function registerUser({ name, email, password }, signal) {
  const { data } = await api.post('/auth/register', { name, email, password }, { publicRequest: true, signal })
  return data.data.user
}

export async function loginUser({ email, password }, signal) {
  const { data } = await api.post('/auth/login', { email, password }, { publicRequest: true, signal })
  return data.data
}

export async function getCurrentUser(signal) {
  const { data } = await api.get('/auth/me', { signal })
  return data.data.user
}
