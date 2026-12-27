export const slotLabels = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
}

export const timeSlots = Object.keys(slotLabels)
export const maxDailyReadings = timeSlots.length
export const minGlucose = 40
export const maxGlucose = 600
