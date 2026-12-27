import LoadingSpinner from './LoadingSpinner.jsx'

const variants = {
  primary: 'bg-primary text-white enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed',
  secondary: 'bg-primary-subtle text-primary-hover enabled:hover:bg-primary-light',
  outline: 'border border-line-strong bg-surface text-ink enabled:hover:bg-surface-secondary',
  danger: 'bg-error text-white enabled:hover:bg-red-700',
}

export default function Button({
  type = 'button', variant = 'primary', loading = false, disabled = false, fullWidth = false,
  leadingIcon: Leading, trailingIcon: Trailing, children, ...props
}) {
  return (
    <button {...props} type={type} disabled={disabled || loading} aria-busy={loading}
      className={`inline-flex min-h-12 items-center justify-center gap-2.5 rounded-control px-5 py-3
        font-semibold enabled:cursor-pointer disabled:opacity-60 ${variants[variant]} ${fullWidth ? 'w-full' : ''}`}>
      {loading ? <LoadingSpinner small /> : Leading && <Leading size={19} aria-hidden="true" />}
      {children}
      {!loading && Trailing && <Trailing size={19} aria-hidden="true" />}
    </button>
  )
}
