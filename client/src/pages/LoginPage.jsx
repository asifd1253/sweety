import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Mail } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'
import { useAuthForm } from '../hooks/useAuthForm.js'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import PasswordInput from '../components/ui/PasswordInput.jsx'

export default function LoginPage() {
  const { login, expired } = useAuth()
  const { state } = useLocation()
  const [showNotice, setShowNotice] = useState(true)
  const { submit, clearError, errors, message, loading } = useAuthForm(login)

  return (
    <>
      <h1 className="text-page">Welcome back</h1>
      <p className="mt-2 text-secondary">Sign in to continue tracking your glucose.</p>
      <form noValidate className="mt-8 space-y-5"
        onChange={event => { setShowNotice(false); clearError(event) }}
        onSubmit={event => { setShowNotice(false); submit(event) }}>
        {showNotice && state?.registered && <Alert variant="success">Account created. Sign in to continue.</Alert>}
        {showNotice && expired && !state?.registered && <Alert>Your session has expired. Please sign in again.</Alert>}
        {message && <Alert variant="error">{message}</Alert>}
        <fieldset disabled={loading} className="space-y-5">
          <Input name="email" type="email" autoComplete="username" label="Email address" icon={Mail}
            defaultValue={state?.email} placeholder="Enter your email address" error={errors.email} required />
          <PasswordInput name="password" placeholder="Enter your password" error={errors.password} required />
        </fieldset>
        <div className="pt-2">
          <Button type="submit" fullWidth loading={loading} trailingIcon={ArrowRight}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </div>
      </form>
      <p className="mt-7 text-center text-[0.9375rem] text-secondary">
        Don’t have an account?{' '}
        <Link className="auth-link" to="/register">Create an account</Link>
      </p>
    </>
  )
}
