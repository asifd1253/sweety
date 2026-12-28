import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { getReports } from '../api/reportsApi.js'
import { getReadings } from '../api/readingsApi.js'
import { useDateQuery } from '../hooks/useDateQuery.js'
import ReportsSection from '../components/reports/ReportsSection.jsx'
import { dateError, todayInKolkata } from '../utils/date.js'
import { slots } from '../constants/readings.js'
import WelcomeSection from '../components/dashboard/WelcomeSection.jsx'
import DateNavigator from '../components/readings/DateNavigator.jsx'
import ReadingGrid from '../components/readings/ReadingGrid.jsx'
import ReadingModal from '../components/readings/ReadingModal.jsx'
import DeleteReadingDialog from '../components/readings/DeleteReadingDialog.jsx'
import Button from '../components/ui/Button.jsx'
import Toast from '../components/ui/Toast.jsx'

export default function DashboardPage() {
  const { user } = useAuth()
  const [now, setNow] = useState(() => new Date())
  const [params, setParams] = useSearchParams()
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState(null)
  const today = todayInKolkata(now)
  const selected = params.get('date')
  const invalid = params.has('date') && (params.getAll('date').length > 1 || !!dateError(selected, today))
  const date = invalid || !selected ? today : selected
  // The report API excludes January of year 1 because it has no supported previous month.
  const canReport = !date.startsWith('0001-01-')
  const { data, loading, error, refresh } = useDateQuery(date, canReport ? getReports : getReadings)
  const readings = canReport ? data?.daily.readings : data
  const count = readings?.length
  const [savedDate, setSavedDate] = useState(null)
  if (savedDate && data && savedDate === date) setSavedDate(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (invalid) setParams({}, { replace: true })
  }, [invalid, setParams])

  function navigate(next) {
    setParams(next === today ? {} : { date: next })
  }

  function finish(message, destination, variant = 'success') {
    setDialog(null)
    setNotice({ message, variant })
    if (variant === 'success') setSavedDate(destination ?? date)
    if (destination && destination !== date) navigate(destination)
    else refresh()
    requestAnimationFrame(() => document.getElementById('daily-readings')?.focus({ preventScroll: true }))
  }

  const dialogProps = {
    reading: dialog?.reading,
    slot: dialog?.slot,
    onClose: () => setDialog(null),
    onComplete: finish,
    onMissing: () => finish('This reading no longer exists. Refreshing your readings.', date, 'info'),
  }

  return (
    <>
      <WelcomeSection name={user.name} date={date} count={count} now={now} />
      <span className="sr-only" role="status">{loading && 'Loading readings and reports…'}</span>
      <section aria-labelledby="daily-readings" className="mt-6 sm:mt-9">
        <div className="mb-4 grid grid-cols-[1fr_auto] items-center gap-y-4 sm:mb-5 lg:grid-cols-[1fr_auto_auto] lg:gap-x-6">
          <h2 id="daily-readings" tabIndex={-1} className="w-fit rounded-sm text-lg font-semibold tracking-tight sm:text-section">Daily readings</h2>
          <div className="col-span-2 row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
            <DateNavigator date={date} today={today} onChange={navigate} />
          </div>
          <div className="text-sm sm:text-base">
            <Button leadingIcon={Plus} disabled={count == null || count >= slots.length}
              onClick={() => setDialog({ type: 'add' })}>Add reading</Button>
          </div>
        </div>
        <ReadingGrid readings={readings} loading={loading} refresh={refresh} onOpen={setDialog}
          error={error && (savedDate === date ? 'Your change was saved. Retry to refresh your readings and reports.' : error)} />
      </section>
      {canReport && !error ? <ReportsSection key={date} reports={data} loading={loading} onAdd={() => setDialog({ type: 'add' })} />
        : <p id="reports" tabIndex={-1} className="mt-6 text-secondary">{error ? 'Reports will appear when readings reload.' : 'Reports are unavailable for this date.'}</p>}
      {dialog?.type === 'delete' ? <DeleteReadingDialog {...dialogProps} />
        : dialog && <ReadingModal {...dialogProps} date={date} today={today} onConflict={refresh} />}
      <Toast notice={notice} onDismiss={setNotice} />
    </>
  )
}
