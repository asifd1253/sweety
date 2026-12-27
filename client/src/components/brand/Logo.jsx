export default function Logo({ compact = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 text-primary ${className}`}>
      <svg viewBox="0 0 40 48" className="h-[1.4em] w-auto" aria-hidden="true">
        <path fill="currentColor" d="M20 1C17 1 2 20 2 28a18 18 0 1 0 36 0C38 20 23 1 20 1Z" />
        <path d="M8 28h6l4-9 5 16 3-7h6" fill="none" stroke="var(--logo-pulse, white)"
          strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={compact ? 'sr-only' : 'font-bold tracking-[-0.045em] text-ink'}>Sweety</span>
    </span>
  )
}
