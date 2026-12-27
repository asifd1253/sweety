import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import Input from './Input.jsx'

export default function PasswordInput({ label = 'Password', autoComplete = 'current-password', ...props }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  const field = props.name === 'confirmPassword' ? 'password confirmation' : 'password'

  return (
    <Input {...props} label={label} icon={LockKeyhole} type={visible ? 'text' : 'password'}
      autoComplete={autoComplete} endControl={
        <button type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${field}`}
          disabled={props.disabled} onClick={() => setVisible(!visible)}
          className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted hover:bg-primary-subtle hover:text-primary">
          <Icon key={String(visible)} size={20} className="password-icon" aria-hidden="true" />
        </button>
      } />
  )
}
