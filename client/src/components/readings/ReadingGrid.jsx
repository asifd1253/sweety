import { slots } from '../../constants/readings.js'
import ReadingCard from './ReadingCard.jsx'
import Button from '../ui/Button.jsx'

export default function ReadingGrid({ readings, error, loading, refresh, onOpen }) {
  if (error) return (
    <div className="rounded-card border bg-surface p-6 text-center">
      <p role="alert" className="mb-4 text-secondary">Couldn’t load readings. {error}</p>
      <Button variant="outline" onClick={refresh}>Retry</Button>
    </div>
  )

  return (
    <div aria-busy={loading} className="grid gap-3 min-[370px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
      {slots.map(slot => loading ? (
        <div key={slot.value} className="rounded-card border bg-surface px-3 pt-4 pb-2 motion-safe:animate-pulse sm:px-5 sm:pt-6 sm:pb-3">
          <div className="size-11 rounded-2xl bg-surface-secondary sm:size-13" />
          <div className="mt-3 h-5 w-4/5 rounded bg-surface-secondary sm:mt-4 sm:h-6.5" />
          <div className="mt-1 mb-3 h-11 w-1/2 rounded bg-surface-secondary sm:mt-2 sm:mb-5" />
          <div className="border-t pt-2 sm:pt-3"><div className="h-11 rounded-control bg-surface-secondary" /></div>
        </div>
      ) : (
        <ReadingCard key={slot.value} slot={slot} onOpen={onOpen}
          reading={readings.find(item => item.timeSlot === slot.value)} />
      ))}
    </div>
  )
}
