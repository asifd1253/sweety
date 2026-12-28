import api from './axios.js'

export async function getReadings(date, { signal } = {}) {
  const { data } = await api.get('/readings', { params: { date }, signal })
  return data.data.readings
}

export async function getReadingById(id) {
  const { data } = await api.get('/readings/' + id)
  return data.data.reading
}

export async function createReading(payload) {
  const { data } = await api.post('/readings', payload)
  return data.data.reading
}

export async function updateReading(id, payload) {
  const { data } = await api.put('/readings/' + id, payload)
  return data.data.reading
}

export async function deleteReading(id) {
  await api.delete('/readings/' + id)
}
