import { useId, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { maxGlucose, minGlucose, slots } from '../../constants/readings.js'
import { useDateQuery } from '../../hooks/useDateQuery.js'
import { getReadings } from '../../api/readingsApi.js'
import { dateError } from '../../utils/date.js'
import { glucoseError, slotError } from '../../utils/readingValidation.js'
import { requestError } from '../../api/axios.js'
import Input from '../ui/Input.jsx'
import Button from '../ui/Button.jsx'

function SlotPicker({ availability, occupied, selected, onSelect, error, disabled }) {
  const id = useId()
  return (
    <fieldset disabled={disabled} aria-describedby={error ? id : undefined} aria-invalid={!!error}>
      <legend className="mb-2 text-[0.9375rem] font-semibold">Time slot <span aria-hidden="true" className="text-primary">*</span></legend>
      {availability.error ? (
        <div className="text-sm">
          <p role="alert" className="text-error">Couldn’t check available slots. {availability.error}</p>
          <button type="button" className="auth-link cursor-pointer" onClick={availability.refresh}>Retry</button>
        </div>
      ) : !availability.data ? (
        <p role="status" className="grid min-h-32 place-items-center rounded-control bg-surface-secondary text-sm text-secondary">
          {availability.loading ? 'Checking available slots…' : 'Select a valid date first.'}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {slots.map(({ value, label, icon: Icon }) => {
            const taken = occupied.has(value)
            const checked = selected === value && !taken
            return (
              <label key={value} className={`relative flex min-h-15 flex-col items-center justify-center gap-1 rounded-control border px-1 py-2 text-center text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary min-[490px]:flex-row min-[490px]:gap-2
                ${taken ? 'cursor-not-allowed bg-surface-secondary text-secondary'
                  : checked ? 'cursor-pointer border-primary bg-primary-subtle text-primary-hover ring-1 ring-primary'
                  : 'cursor-pointer border-line-strong hover:bg-primary-subtle'}`}>
                <input type="radio" required name="timeSlot" value={value} checked={checked} disabled={taken}
                  className="sr-only" onChange={() => onSelect(value)} />
                <Icon size={18} aria-hidden="true" className="shrink-0" />
                <span>{label}{taken && <span className="block text-xs">Recorded</span>}</span>
                {checked && <CheckCircle2 size={16} aria-hidden="true" className="absolute top-2 right-2 min-[490px]:static" />}
              </label>
            )
          })}
        </div>
      )}
      {error && <p id={id} role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </fieldset>
  )
}

export default function ReadingForm({ date, today, reading, slot, onClose, busy, setBusy, onSave, onConflict }) {
  const [readingDate, setDate] = useState(reading?.readingDate ?? date)
  const [choice, setChoice] = useState(reading?.timeSlot ?? slot?.value)
  const [value, setValue] = useState(String(reading?.glucoseValue ?? ''))
  const [errors, setErrors] = useState({})
  const submitting = useRef(false)
  const invalidDate = dateError(readingDate, today)
  const availability = useDateQuery(invalidDate ? '' : readingDate, getReadings)
  const occupied = new Set(availability.data?.filter(item => item.id !== reading?.id).map(item => item.timeSlot))
  const timeSlot = choice ?? slots.find(item => !occupied.has(item.value))?.value
  const invalidSlot = availability.data && slotError(timeSlot, occupied)

  async function submit(event) {
    event.preventDefault()
    if (submitting.current || availability.loading || availability.error) return
    const form = event.currentTarget
    const fields = { readingDate: invalidDate, timeSlot: invalidSlot, glucoseValue: glucoseError(value) }
    setErrors(fields)
    if (fields.readingDate || fields.timeSlot || fields.glucoseValue) {
      const target = fields.readingDate ? form.elements.readingDate : fields.timeSlot
        ? form.querySelector('input[type=radio]:enabled') ?? form.elements.readingDate : form.elements.glucoseValue
      target.focus()
      return
    }
    submitting.current = true
    setBusy(true)
    try {
      await onSave({ readingDate, timeSlot, glucoseValue: Number(value) })
    } catch (error) {
      const { message, errors: serverFields } = requestError(error)
      if (error.response?.status === 409) {
        setChoice(timeSlot)
        setErrors({ timeSlot: message })
        availability.refresh()
        onConflict()
      } else {
        setErrors(serverFields ?? { form: message })
      }
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <Input label="Date" name="readingDate" type="date" min="0001-01-01" max={today} required
        disabled={busy} value={readingDate} error={invalidDate || errors.readingDate}
        onChange={event => {
          setDate(event.target.value)
          setErrors({ glucoseValue: errors.glucoseValue })
        }} />
      <SlotPicker availability={availability} occupied={occupied} selected={timeSlot} disabled={busy}
        error={invalidSlot || errors.timeSlot} onSelect={next => {
          setChoice(next)
          setErrors({ ...errors, timeSlot: undefined })
        }} />
      <Input label="Glucose value" name="glucoseValue" inputMode="numeric" autoComplete="off" required
        placeholder="Enter value" suffix="mg/dl" disabled={busy} value={value} error={errors.glucoseValue}
        helper={`Enter a whole number between ${minGlucose} and ${maxGlucose} mg/dl.`}
        onChange={event => {
          setValue(event.target.value)
          setErrors({ ...errors, glucoseValue: undefined })
        }} />
      {errors.form && <p role="alert" className="text-sm text-error">{errors.form}</p>}
      <div className="flex flex-col-reverse justify-end gap-3 min-[380px]:flex-row">
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={busy} disabled={availability.loading || !!availability.error || occupied.size === slots.length}>
          {reading ? 'Save changes' : 'Save reading'}
        </Button>
      </div>
    </form>
  )
}
