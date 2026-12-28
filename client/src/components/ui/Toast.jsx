import { useEffect } from 'react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'

const variants = {
  success: [CircleCheck, 'text-success'],
  error: [CircleAlert, 'text-error'],
  info: [Info, 'text-info'],
}

export default function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (notice?.variant !== 'success') return
    const timer = setTimeout(() => onDismiss(null), 4500)
    return () => clearTimeout(timer)
  }, [notice, onDismiss])

  const [Icon, color] = variants[notice?.variant ?? 'info']
  return (
    <div role="status" aria-atomic="true" className="fixed inset-x-4 bottom-4 z-20 mx-auto w-fit max-w-[calc(100%-2rem)]">
      {notice && (
        <div className="flex items-center gap-3 rounded-control border bg-surface py-2 pr-2 pl-4 text-sm font-medium shadow-lg">
          <Icon size={21} className={'shrink-0 ' + color} aria-hidden="true" />
          {notice.message}
          <button aria-label="Dismiss notification" onClick={() => onDismiss(null)}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control hover:bg-surface-secondary">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
