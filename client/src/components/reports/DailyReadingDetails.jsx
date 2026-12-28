import Modal from '../ui/Modal.jsx'
import { slots } from '../../constants/readings.js'
import { formatDate } from '../../utils/date.js'
import { readingCount } from '../../utils/formatters.js'

export default function DailyReadingDetails({ daily, onClose }) {
  return (
    <Modal open title="Daily readings" onClose={onClose}>
      <p className="mb-3 text-sm text-secondary">{formatDate(daily.startDate)} · {readingCount(daily.count)}</p>
      <ul className="divide-y border-t">
        {daily.readings.map(({ id, timeSlot, glucoseValue }) => {
          const { icon: Icon, color, label } = slots.find(slot => slot.value === timeSlot)
          return (
            <li key={id} className="flex items-center gap-2 py-4 text-sm font-medium last:pb-1 sm:gap-3 sm:text-base">
              <span className={`grid size-9 shrink-0 place-items-center rounded-control ${color}`}>
                <Icon size={20} aria-hidden="true" />
              </span>
              {label}
              <span className="ml-auto text-lg font-semibold whitespace-nowrap tabular-nums">
                {glucoseValue} <span className="text-sm font-medium text-secondary">mg/dl</span>
              </span>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
