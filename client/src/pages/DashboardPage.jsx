import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useReadings } from '../hooks/useReadings.js'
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
  const day = useReadings(date)
  const count = day.readings?.length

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
    if (destination && destination !== date) navigate(destination)
    else day.refresh()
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
      <section aria-labelledby="daily-readings" className="mt-6 sm:mt-9">
        <div className="mb-4 grid grid-cols-[1fr_auto] items-center gap-y-4 sm:mb-5 lg:grid-cols-[1fr_auto_auto] lg:gap-x-6">
          <h2 id="daily-readings" tabIndex={-1} className="text-lg font-semibold tracking-tight focus:outline-none sm:text-section">Daily readings</h2>
          <div className="col-span-2 row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
            <DateNavigator date={date} today={today} onChange={navigate} />
          </div>
          <div className="text-sm sm:text-base">
            <Button leadingIcon={Plus} disabled={count == null || count >= slots.length}
              onClick={() => setDialog({ type: 'add' })}>Add reading</Button>
          </div>
        </div>
        <ReadingGrid {...day} onOpen={setDialog} />
      </section>
      {dialog?.type === 'delete' ? <DeleteReadingDialog {...dialogProps} />
        : dialog && <ReadingModal {...dialogProps} date={date} today={today} onConflict={day.refresh} />}
      <Toast notice={notice} onDismiss={setNotice} />
    </>
  )
}
