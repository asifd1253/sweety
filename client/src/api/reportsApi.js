import api from './axios.js'

export async function getReports(date, { signal } = {}) {
  const { data } = await api.get('/reports', { params: { date }, signal })
  return data.data
}
