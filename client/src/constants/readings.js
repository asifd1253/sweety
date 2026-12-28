import { Coffee, Moon, Sun, Sunrise } from 'lucide-react'

export const slots = [
  { value: 'MORNING_FASTING', label: 'Morning (fasting)', icon: Sunrise, color: 'bg-fasting-bg text-fasting' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast', icon: Coffee, color: 'bg-breakfast-bg text-breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch', icon: Sun, color: 'bg-lunch-bg text-lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner', icon: Moon, color: 'bg-dinner-bg text-dinner' },
]

export const minGlucose = 40
export const maxGlucose = 600
