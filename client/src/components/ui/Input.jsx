import { useId } from 'react'
import { CircleAlert } from 'lucide-react'

export default function Input({
  label, icon: Icon, required, helper, error, endControl, suffix, ...props
}) {
  const id = useId()
  const description = [helper && id + '-help', error && id + '-error'].filter(Boolean).join(' ')

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[0.9375rem] font-semibold">
        {label}{required && <span aria-hidden="true" className="text-primary"> *</span>}
      </label>
      <div className="relative">
        {Icon && <Icon size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />}
        <input {...props} id={id} required={required} aria-invalid={!!error} aria-describedby={description || undefined}
          className={`min-h-[52px] w-full min-w-0 rounded-control border bg-surface py-3 placeholder:text-muted
            focus:border-primary focus:ring-3 focus:ring-primary-light focus:outline-none disabled:bg-surface-secondary
            ${error ? 'border-error' : 'border-line-strong'} ${Icon ? 'pl-12' : 'pl-4'}
            ${suffix ? 'pr-20 text-xl font-semibold tabular-nums placeholder:text-base placeholder:font-normal' : 'text-base'}
            ${suffix ? '' : endControl ? 'pr-13' : 'pr-4'}`} />
        {suffix && <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-secondary">{suffix}</span>}
        {endControl}
      </div>
      {helper && <p id={id + '-help'} className="mt-2 text-sm text-secondary">{helper}</p>}
      {error && <p role="alert" id={id + '-error'} className="mt-2 flex items-start gap-1.5 text-sm text-error">
        <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{error}
      </p>}
    </div>
  )
}
