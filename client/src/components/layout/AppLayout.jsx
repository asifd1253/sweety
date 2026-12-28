import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import Logo from '../brand/Logo.jsx'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [confirm, setConfirm] = useState(false)
  const names = user.name.split(/\s+/)
  const initials = [names[0], names.length > 1 && names.at(-1)]
    .filter(Boolean).map(word => [...word][0]).join('').toUpperCase()

  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-surface">
        <nav aria-label="Account" className="page-width flex min-h-18 items-center gap-3">
          <Logo className="text-2xl sm:text-[1.625rem]" />
          <span className="hidden border-l border-line-strong pl-4 text-sm text-secondary lg:block">Blood Glucose Tracker</span>
          <span aria-hidden="true" className="ml-auto grid size-10 shrink-0 place-items-center rounded-full bg-primary-light font-semibold text-primary-hover">{initials}</span>
          <span title={user.name} className="hidden max-w-48 truncate font-medium sm:block">{user.name}</span>
          <button type="button" aria-label="Log out" onClick={() => setConfirm(true)}
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control px-3 font-medium text-secondary hover:bg-surface-secondary">
            <LogOut size={19} aria-hidden="true" /><span className="hidden sm:inline">Log out</span>
          </button>
        </nav>
      </header>
      <main className="page-width py-5 sm:py-8 lg:py-10"><Outlet /></main>
      <ConfirmDialog open={confirm} title="Log out of Sweety?" confirmLabel="Log out"
        onClose={() => setConfirm(false)} onConfirm={logout}>
        You’ll need to sign in again to access your account.
      </ConfirmDialog>
    </>
  )
}
