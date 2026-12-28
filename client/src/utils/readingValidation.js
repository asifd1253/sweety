import { minGlucose, maxGlucose, slots } from '../constants/readings.js'

export function glucoseError(value) {
  if (value == null || !String(value).trim()) return 'Please enter a glucose value.'
  if (!/^\d+$/.test(value)) return 'Glucose value must be a whole number.'
  if (Number(value) < minGlucose || Number(value) > maxGlucose) {
    return `Value must be between ${minGlucose} and ${maxGlucose} mg/dl.`
  }
}

export function slotError(timeSlot, occupied) {
  if (occupied.size >= slots.length) return `You can add only ${slots.length} readings per day.`
  const slot = slots.find(item => item.value === timeSlot)
  if (!slot) return 'Please select a time slot.'
  if (occupied.has(timeSlot)) {
    const article = slot.label.startsWith('After') ? 'an' : 'a'
    return `You already have ${article} ${slot.label} reading for this date.`
  }
}
