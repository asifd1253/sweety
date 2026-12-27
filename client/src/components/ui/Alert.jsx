import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'

const variants = {
  success: [CircleCheck, 'bg-green-50 text-green-800'],
  error: [CircleAlert, 'bg-red-50 text-red-800'],
  info: [Info, 'bg-blue-50 text-blue-800'],
  warning: [TriangleAlert, 'bg-amber-50 text-amber-900'],
}

export default function Alert({ variant = 'info', children }) {
  const [Icon, style] = variants[variant]
  return (
    <div role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-control px-4 py-3 text-sm font-medium ${style}`}>
      <Icon size={19} aria-hidden="true" className="shrink-0" />
      {children}
    </div>
  )
}
