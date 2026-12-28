import hills from '../../assets/hills.svg'
import { slots } from '../../constants/readings.js'
import { greeting, formatDate } from '../../utils/date.js'

function DailyProgress({ count, date }) {
  return (
    <div className="mt-5 max-w-72">
      <p aria-live="polite" className="min-h-5 text-sm font-semibold text-primary-pressed">
        {count != null && `${count} of ${slots.length} readings recorded`}
      </p>
      <div role="progressbar" aria-label={'Readings recorded on ' + formatDate(date)}
        aria-valuenow={count} aria-valuemax={slots.length} className="mt-2 flex gap-1.5">
        {slots.map(({ value }, index) => (
          <span key={value} className={`h-2 flex-1 rounded-full ${index < count ? 'bg-primary' : 'bg-primary/15'}`} />
        ))}
      </div>
    </div>
  )
}

export default function WelcomeSection({ name, date, count, now }) {
  const message = count === slots.length ? 'All four readings recorded for this day.'
    : count === 0 ? 'Add your first reading for this day to get started.'
    : 'Let’s keep track of your glucose readings.'

  return (
    <section className="relative overflow-hidden rounded-card border border-primary/10 bg-primary-light/55 p-5 sm:p-7 lg:px-9">
      <img src={hills} alt="" className="absolute right-0 bottom-0 hidden w-[46%] max-w-[510px] mask-l-from-50% sm:block" />
      <div className="relative sm:max-w-[62%]">
        <h1 className="truncate text-2xl font-bold tracking-tight text-primary-pressed sm:text-page"
          title={name}>{greeting(now)}, {name.split(/\s+/)[0]}</h1>
        <p className="mt-1.5 text-sm text-secondary sm:text-base">{message}</p>
        <DailyProgress count={count} date={date} />
      </div>
    </section>
  )
}
