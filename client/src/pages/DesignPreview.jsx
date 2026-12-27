import { useState } from 'react'
import {
  CircleAlert, CircleCheck, Coffee, FlaskConical, Info, Moon, RotateCcw,
  Sun, Sunrise, TriangleAlert,
} from 'lucide-react'
import Logo from '../components/brand/Logo.jsx'

const shades = [
  ['Pressed', 'bg-primary-pressed'],
  ['Hover', 'bg-primary-hover'],
  ['Primary', 'bg-primary'],
  ['Light', 'bg-primary-light'],
  ['Subtle', 'bg-primary-subtle'],
]

const statuses = [
  ['Success', CircleCheck, 'text-success'],
  ['Error', CircleAlert, 'text-error'],
  ['Warning', TriangleAlert, 'text-warning'],
  ['Info', Info, 'text-info'],
]

const slots = [
  ['Morning (fasting)', Sunrise, 'bg-fasting-bg text-fasting'],
  ['After breakfast', Coffee, 'bg-breakfast-bg text-breakfast'],
  ['After lunch', Sun, 'bg-lunch-bg text-lunch'],
  ['After dinner', Moon, 'bg-dinner-bg text-dinner'],
]

const panel = 'min-w-0 rounded-card border bg-surface p-5 sm:p-6 lg:p-7'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-[0.9375rem] font-semibold'

function ControlsPreview() {
  const [value, setValue] = useState('')
  const invalid = !value.trim()

  return (
    <section className={panel}>
      <h2 className="text-section">Form controls</h2>
      <label htmlFor="sample" className="mt-5 block text-sm font-medium">Glucose value</label>
      <div className="relative mt-2">
        <input id="sample" value={value} placeholder="Enter a value" inputMode="numeric"
          aria-invalid={invalid} aria-describedby="sample-hint unit"
          onChange={event => setValue(event.target.value)}
          className="min-h-12 w-full rounded-control border border-muted py-2 pr-20 pl-4 placeholder:text-muted aria-invalid:border-error" />
        <span id="unit" className="absolute top-1/2 right-4 -translate-y-1/2 text-sm text-secondary">mg/dl</span>
      </div>
      <p id="sample-hint" aria-live="polite" className={`mt-2 flex items-center gap-2 text-sm ${invalid ? 'text-error' : 'text-secondary'}`}>
        {invalid && <CircleAlert size={16} className="shrink-0" aria-hidden="true" />}
        {invalid ? 'Please enter a glucose value.' : 'Preview only. Nothing is saved.'}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3 min-[450px]:flex min-[450px]:flex-wrap">
        <button type="button" className={`${button} bg-primary text-white hover:bg-primary-hover active:bg-primary-pressed`}
          onClick={() => setValue('112')}>
          Use sample
        </button>
        <button type="button" className={`${button} border border-line-strong bg-surface hover:bg-surface-secondary active:bg-line`}
          onClick={() => setValue('')}>
          <RotateCcw size={16} aria-hidden="true" /> Reset
        </button>
        <button type="button" disabled className={`${button} col-span-2 bg-surface-secondary text-secondary`}>Disabled</button>
      </div>
    </section>
  )
}

export default function DesignPreview() {
  return (
    <>
      <header className="border-b bg-surface">
        <div className="page-width flex min-h-18 items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Logo className="text-[1.625rem]" />
            <span className="hidden border-l border-line-strong pl-5 text-sm font-medium text-secondary sm:block">Blood Glucose Tracker</span>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-subtle px-3 py-1.5 text-sm font-medium text-primary-hover">
            <FlaskConical size={16} aria-hidden="true" /> Sample data
          </span>
        </div>
      </header>

      <main className="page-width grid gap-4 py-5 sm:gap-6 sm:py-8 lg:grid-cols-2">
        <div className="relative isolate overflow-hidden rounded-card bg-primary px-5 py-7 text-white sm:p-9 lg:col-span-2">
          <svg className="absolute inset-y-0 right-0 -z-10 h-full w-[65%] text-primary-light opacity-30 max-sm:opacity-10"
            viewBox="0 0 720 160" preserveAspectRatio="none" fill="none" aria-hidden="true">
            {Array.from({ length: 28 }, (_, i) => (
              <path key={i} stroke="currentColor" strokeWidth="0.85"
                d={`M0 ${178 + i * 2} C 155 ${146 - i * 5}, 230 ${-50 + i * 8}, 390 ${80 + i * 3} S 610 ${175 - i * 9}, 750 ${-45 + i * 4}`} />
            ))}
          </svg>
          <div className="absolute top-1/2 right-[12%] hidden -translate-y-1/2 sm:block" aria-hidden="true">
            <Logo compact className="text-[3.75rem] text-white! [--logo-pulse:var(--color-primary)]" />
          </div>
          <h1 className="text-page">Design preview</h1>
          <p className="mt-2 max-w-[75%] text-primary-subtle max-sm:max-w-none">
            Sweety’s colors, type, and controls.
          </p>
        </div>

        <section className={panel}>
          <h2 className="text-section">Color palette</h2>
          <ul className="mt-5 grid grid-cols-2 gap-y-3 text-sm text-secondary min-[380px]:grid-cols-5 min-[380px]:text-center">
            {shades.map(([name, color]) => (
              <li key={name} className="group max-[380px]:flex max-[380px]:items-center max-[380px]:gap-2">
                <div className={`max-[380px]:size-6 max-[380px]:rounded-md min-[380px]:mb-2.5 min-[380px]:h-16 min-[380px]:group-first:rounded-l-control min-[380px]:group-last:rounded-r-control ${color}`} />
                {name}
              </li>
            ))}
          </ul>
          <ul className="mt-5 grid grid-cols-2 gap-3 border-t pt-5 text-sm font-medium sm:flex sm:justify-between">
            {statuses.map(([name, Icon, color]) => (
              <li key={name} className={`flex items-center gap-2 ${color}`}>
                <Icon size={19} aria-hidden="true" />{name}
              </li>
            ))}
          </ul>
        </section>

        <section className={panel}>
          <div className="flex items-center justify-between">
            <h2 className="text-section">Typography</h2>
            <span className="text-sm font-medium text-secondary">Inter</span>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 lg:min-h-[94px]">
            <div>
              <p className="text-card">Blood glucose</p>
              <p className="mt-1 text-sm text-secondary">Sample reading</p>
            </div>
            <p className="flex items-baseline gap-2"><span className="text-value tabular-nums">112</span>
              <span className="text-base font-medium text-secondary">mg/dl</span>
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 border-t pt-5 max-[380px]:flex-col">
            <span className="text-base">Body text</span>
            <span className="text-sm text-secondary">Supporting text</span>
            <span className="text-base font-semibold text-primary">Button label</span>
          </div>
        </section>

        <section className={panel}>
          <h2 className="text-section">Reading slots</h2>
          <ul className="mt-5 grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:mt-7 lg:gap-y-8">
            {slots.map(([name, Icon, color]) => (
              <li key={name} className="flex items-center gap-3 font-medium">
                <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${color}`}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                {name}
              </li>
            ))}
          </ul>
        </section>
        <ControlsPreview />
      </main>
    </>
  )
}
