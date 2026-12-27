import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Mail, UserRound } from 'lucide-react'
import { registerUser } from '../api/authApi.js'
import { useAuthForm } from '../hooks/useAuthForm.js'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import PasswordInput from '../components/ui/PasswordInput.jsx'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { submit, clearError, errors, message, loading } = useAuthForm(async (values, signal) => {
    const user = await registerUser(values, signal)
    if (!signal.aborted) navigate('/login', { replace: true, state: { registered: true, email: user.email } })
  })

  return (
    <>
      <h1 className="text-page">Create your account</h1>
      <p className="mt-2 text-secondary">Start tracking your glucose readings with Sweety.</p>
      <form noValidate onSubmit={submit} onChange={clearError} className="mt-6 space-y-5">
        {message && <Alert variant="error">{message}</Alert>}
        <fieldset disabled={loading} className="space-y-4">
          <Input label="Full name" name="name" autoComplete="name" icon={UserRound}
            placeholder="Enter your full name" error={errors.name} required />
          <Input label="Email address" name="email" type="email" autoComplete="email" icon={Mail}
            placeholder="Enter your email address" error={errors.email} required />
          <PasswordInput name="password" autoComplete="new-password" placeholder="Create a password"
            helper="At least 8 characters, up to 72 UTF-8 bytes." error={errors.password} required />
          <PasswordInput label="Confirm password" name="confirmPassword" autoComplete="new-password"
            placeholder="Repeat password" error={errors.confirmPassword} required />
        </fieldset>
        <div className="pt-1">
          <Button type="submit" fullWidth loading={loading} trailingIcon={ArrowRight}>
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </div>
      </form>
      <p className="mt-6 text-center text-[0.9375rem] text-secondary">
        Already have an account? <Link className="auth-link" to="/login">Sign in</Link>
      </p>
    </>
  )
}
