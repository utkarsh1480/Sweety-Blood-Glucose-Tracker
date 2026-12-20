import { Moon, Sun, Sunrise, Sunset } from 'lucide-react'

export const slots = [
  { value: 'MORNING_FASTING', label: 'Morning (fasting)', icon: Sunrise },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast', icon: Sun },
  { value: 'AFTER_LUNCH', label: 'After lunch', icon: Sunset },
  { value: 'AFTER_DINNER', label: 'After dinner', icon: Moon },
]
