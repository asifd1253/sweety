import { useEffect, useState } from 'react'
import { AuthContext } from '../hooks/useAuth.js'
import { getCurrentUser, loginUser } from '../api/authApi.js'
import { tokenKey } from '../api/axios.js'

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey))
  const [user, setUser] = useState(null)
  const [expired, setExpired] = useState(false)
  const [restoreFailed, setRestoreFailed] = useState(false)

  function logout() {
    sessionStorage.removeItem(tokenKey)
    setToken(null)
    setUser(null)
    setExpired(false)
    setRestoreFailed(false)
  }

  useEffect(() => {
    function expire() {
      logout()
      setExpired(true)
    }
    window.addEventListener('sweety:session-expired', expire)
    return () => window.removeEventListener('sweety:session-expired', expire)
  }, [])

  useEffect(() => {
    if (!token || user || restoreFailed) return
    const controller = new AbortController()
    const current = () => !controller.signal.aborted && sessionStorage.getItem(tokenKey) === token
    getCurrentUser(controller.signal)
      .then(profile => { if (current()) setUser(profile) })
      .catch(() => { if (current()) setRestoreFailed(true) })
    return () => controller.abort()
  }, [token, user, restoreFailed])

  async function login(credentials, signal) {
    const session = await loginUser(credentials, signal)
    if (signal.aborted) return
    sessionStorage.setItem(tokenKey, session.token)
    setToken(session.token)
    setUser(session.user)
    setExpired(false)
  }

  const value = {
    user, login, logout, expired, restoreFailed,
    initializing: Boolean(token && !user && !restoreFailed),
    retry: () => setRestoreFailed(false),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
