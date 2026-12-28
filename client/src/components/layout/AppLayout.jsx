import { useState } from 'react'
import { LayoutDashboard, ClipboardList, LogOut } from 'lucide-react'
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
        <nav aria-label="Main" className="page-width flex min-h-18 flex-wrap items-center gap-x-2 pt-2 sm:gap-x-3 sm:pt-0">
          <Logo className="text-2xl sm:text-[1.625rem]" />
          <div className="order-last flex w-full justify-around border-t sm:order-none sm:ml-3 sm:w-auto sm:border-t-0 sm:border-l sm:pl-3">
            <a href="#daily-readings" className="section-link"><LayoutDashboard size={17} aria-hidden="true" />Dashboard</a>
            <a href="#reports" className="section-link"><ClipboardList size={17} aria-hidden="true" />Reports</a>
          </div>
          <div className="flex min-w-10 flex-1 items-center justify-end gap-2 sm:gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-light font-semibold text-primary-hover">{initials}</span>
            <span title={user.name} className="min-w-0 max-w-48 truncate text-sm font-medium max-[370px]:sr-only sm:max-md:sr-only lg:text-base">{user.name}</span>
          </div>
          <button type="button" aria-label="Log out" onClick={() => setConfirm(true)}
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control px-3 font-medium text-secondary hover:bg-surface-secondary">
            <LogOut size={19} aria-hidden="true" /><span className="hidden md:inline">Log out</span>
          </button>
        </nav>
      </header>
      <main key={user.id} className="page-width py-5 sm:py-7"><Outlet /></main>
      <ConfirmDialog open={confirm} title="Log out of Sweety?" confirmLabel="Log out"
        onClose={() => setConfirm(false)} onConfirm={logout}>
        You’ll need to sign in again to access your account.
      </ConfirmDialog>
    </>
  )
}
