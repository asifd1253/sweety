import { useEffect } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import AuthProvider from './context/AuthContext.jsx'
import { useAuth } from './hooks/useAuth.js'
import AuthLayout from './components/layout/AuthLayout.jsx'
import AppLayout from './components/layout/AppLayout.jsx'
import Button from './components/ui/Button.jsx'
import LoadingSpinner from './components/ui/LoadingSpinner.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'

function PublicOnly() {
  const { user } = useAuth()
  return user ? <Navigate to="/dashboard" replace /> : <AuthLayout><Outlet /></AuthLayout>
}

function Protected() {
  const { user } = useAuth()
  return user ? <AppLayout /> : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { user, initializing, restoreFailed, retry, logout } = useAuth()
  const { pathname } = useLocation()

  useEffect(() => {
    const heading = document.querySelector('main h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    window.scrollTo(0, 0)
  }, [pathname, initializing, restoreFailed])

  if (initializing) return (
    <main role="status" className="flex min-h-dvh items-center justify-center gap-3 text-primary">
      <LoadingSpinner /> Checking your session…
    </main>
  )

  if (restoreFailed) return (
    <main className="grid min-h-dvh place-content-center gap-5 p-5 text-center">
      <h1 className="text-section">We couldn’t check your session</h1>
      <p className="text-secondary">Check your connection and try again.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={retry}>Try again</Button>
        <Button variant="outline" onClick={logout}>Log out</Button>
      </div>
    </main>
  )

  return (
    <Routes>
      <Route path="/" element={<Navigate replace to={user ? '/dashboard' : '/login'} />} />
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<Protected />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
      <Route path="*" element={
        <main className="grid min-h-dvh place-content-center gap-3 p-5 text-center">
          <p className="font-semibold text-primary">404</p>
          <h1 className="text-page">Page not found</h1>
          <Link className="auth-link" to="/">Return to Sweety</Link>
        </main>
      } />
    </Routes>
  )
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>
}
