import { useEffect, useRef, useState } from 'react'
import { requestError } from '../api/axios.js'

// Match the server's Zod email format without adding a client dependency.
const emailPattern = /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/

function validate({ name, email, password, confirmPassword }) {
  const errors = {}
  if (name !== undefined) {
    if (!name) errors.name = 'Please enter your full name.'
    else if (name.includes('\0')) errors.name = 'Please enter a valid name.'
    else if ([...name].length < 2 || [...name].length > 100) errors.name = 'Name must be between 2 and 100 characters.'
  }
  if (!email || email.length > 255 || !emailPattern.test(email)) errors.email = 'Please enter a valid email address.'
  if (!password.trim()) errors.password = 'Please enter your password.'
  else if (new TextEncoder().encode(password).length > 72) errors.password = 'Password must be at most 72 UTF-8 bytes.'
  else if (confirmPassword !== undefined && [...password].length < 8) errors.password = 'Password must be at least 8 characters.'
  if (confirmPassword === '') errors.confirmPassword = 'Please confirm your password.'
  else if (confirmPassword !== undefined && password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.'
  return errors
}

export function useAuthForm(onSubmit) {
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const pending = useRef(null)

  useEffect(() => () => pending.current?.abort(), [])

  function clearError(event) {
    const { name } = event.target
    setMessage('')
    setErrors(previous => {
      const next = { ...previous }
      delete next[name]
      if (name === 'password') delete next.confirmPassword
      return next
    })
  }

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    values.email = values.email.trim().toLowerCase()
    if (values.name !== undefined) values.name = values.name.trim()
    const issues = validate(values)
    setErrors(issues)
    setMessage('')
    const first = Object.keys(issues)[0]
    if (first) {
      form.elements.namedItem(first).focus()
      return
    }

    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    try {
      await onSubmit(values, controller.signal)
    } catch (error) {
      if (controller.signal.aborted) return
      const result = requestError(error)
      if (result.errors) setErrors(result.errors)
      setMessage(result.message)
    } finally {
      pending.current = null
      setLoading(false)
    }
  }

  return { errors, message, loading, submit, clearError }
}
