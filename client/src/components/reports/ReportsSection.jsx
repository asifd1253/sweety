import { useState } from 'react'
import { CalendarDays, CalendarRange, CalendarCheck } from 'lucide-react'
import DailyReadingDetails from './DailyReadingDetails.jsx'
import ReportCard from './ReportCard.jsx'

const periods = [
  { key: 'daily', title: 'Daily', icon: CalendarCheck, empty: 'No readings recorded for this day.' },
  { key: 'monthToDate', title: 'Month to date', icon: CalendarRange, empty: 'No readings recorded this month so far.' },
  { key: 'monthly', title: 'Previous month', icon: CalendarDays, empty: 'No readings recorded for the previous month.' },
]

function ReportSkeleton() {
  return (
    <div aria-hidden="true" className="rounded-card border bg-surface p-5 motion-safe:animate-pulse">
      <div className="h-11 w-3/4 rounded-control bg-surface-secondary" />
      <div className="my-5 h-16 w-2/3 rounded-control bg-surface-secondary" />
      <div className="mb-4 h-12 rounded-control bg-surface-secondary" />
      <div className="border-t pt-4"><div className="h-6 w-1/2 rounded bg-surface-secondary" /></div>
    </div>
  )
}

export default function ReportsSection({ reports, loading, onAdd }) {
  const [showDetails, setShowDetails] = useState(false)
  const dailyAction = reports?.daily.count ? () => setShowDetails(true) : onAdd
  return (
    <section aria-labelledby="reports" className="mt-8 sm:mt-10">
      <h2 id="reports" tabIndex={-1} className="w-fit rounded-sm text-section">Glucose reports</h2>
      <p className="mt-1 text-sm text-secondary">Review your daily and monthly readings.</p>
      <div aria-busy={loading} className="mt-4 grid gap-4 md:grid-cols-3 lg:gap-5">
        {periods.map(({ key, ...period }) => loading ? <ReportSkeleton key={key} /> : (
          <ReportCard key={key} {...period} report={reports[key]}
            onAction={key === 'daily' ? dailyAction : undefined} />
        ))}
      </div>
      {showDetails && reports && <DailyReadingDetails daily={reports.daily} onClose={() => setShowDetails(false)} />}
    </section>
  )
}
