import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { dateError, formatDate, shiftDay } from '../../utils/date.js'

const arrow = 'grid size-11 shrink-0 place-items-center rounded-control enabled:cursor-pointer enabled:hover:bg-primary-subtle disabled:text-line-strong'

export default function DateNavigator({ date, today, onChange }) {
  const current = date === today
  return (
    <div role="group" aria-label="Reading date" className="flex items-center gap-1.5 sm:gap-3">
      <div className="flex min-w-0 flex-1 items-center rounded-control border bg-surface shadow-xs">
        <button className={arrow} aria-label="Previous day" disabled={date === '0001-01-01'}
          onClick={() => onChange(shiftDay(date, -1))}><ChevronLeft size={19} /></button>
        <label className="relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg text-center text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-primary sm:min-w-48">
          <CalendarDays size={18} aria-hidden="true" className="shrink-0 text-primary" />
          <time dateTime={date}>
            <span className="min-[365px]:hidden">{formatDate(date, true)}</span>
            <span className="hidden min-[365px]:inline">{formatDate(date)}</span>
          </time>
          <input aria-label="Choose date" type="date" min="0001-01-01" max={today} value={date}
            className="absolute inset-0 size-full min-w-0 cursor-pointer rounded-lg bg-surface opacity-0 focus-visible:opacity-100"
            onClick={event => event.currentTarget.showPicker?.()}
            onChange={event => {
              const next = event.target.value
              if (!dateError(next, today)) onChange(next)
            }} />
        </label>
        <button className={arrow} aria-label="Next day" disabled={current}
          onClick={() => onChange(shiftDay(date, 1))}><ChevronRight size={19} /></button>
      </div>
      <button disabled={current} aria-current={current ? 'date' : undefined} onClick={() => onChange(today)}
        className="min-h-11 rounded-control px-2 text-sm font-semibold text-primary enabled:cursor-pointer enabled:hover:bg-primary-light disabled:bg-primary-light disabled:text-primary-hover sm:px-3">
        Today
      </button>
    </div>
  )
}
