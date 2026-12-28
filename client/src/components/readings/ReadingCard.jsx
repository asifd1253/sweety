import { Pencil, Plus, Trash2 } from 'lucide-react'

const action = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control text-sm font-semibold'

export default function ReadingCard({ slot, reading, onOpen }) {
  const { icon: Icon, label, color } = slot
  return (
    <article className="flex flex-col rounded-card border bg-surface px-3 pt-4 pb-2 shadow-xs hover:border-line-strong hover:shadow-sm motion-safe:transition sm:px-5 sm:pt-6 sm:pb-3">
      <div className={`grid size-11 place-items-center rounded-2xl sm:size-13 ${color}`}>
        <Icon aria-hidden="true" className="size-6 sm:size-7" />
      </div>
      <h3 className="mt-3 text-sm font-semibold tracking-tight sm:mt-4 sm:text-card">{label}</h3>
      <div className="mt-1 mb-3 flex min-h-11 flex-1 items-center sm:mt-2 sm:mb-5">
        {reading ? (
          <p className="text-value tabular-nums">{reading.glucoseValue} <span className="text-sm font-medium tracking-normal text-secondary sm:text-base">mg/dl</span></p>
        ) : <p className="text-sm text-muted sm:text-base">No reading yet</p>}
      </div>
      <div className="flex items-center justify-between border-t pt-2 sm:pt-3">
        {reading ? (
          <>
            <button aria-label={'Edit ' + label} onClick={() => onOpen({ type: 'edit', reading })}
              className={action + ' text-primary hover:bg-primary-subtle sm:px-2'}>
              <Pencil size={18} /><span className="hidden sm:inline">Edit</span>
            </button>
            <button aria-label={'Delete ' + label} onClick={() => onOpen({ type: 'delete', reading, slot })}
              className={action + ' text-error hover:bg-red-50 sm:px-2'}>
              <Trash2 size={18} /><span className="hidden sm:inline">Delete</span>
            </button>
          </>
        ) : (
          <button aria-label={'Add reading for ' + label} onClick={() => onOpen({ type: 'add', slot })}
            className={action + ' w-full bg-primary-subtle text-primary hover:bg-primary-light'}>
            <Plus size={18} />Add reading
          </button>
        )}
      </div>
    </article>
  )
}
