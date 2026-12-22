import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

const API_URL = 'http://localhost:3001'

export const ProtectedRoute = ({ children, guestOnly = false }) => {
  const location = useLocation()
  const [session, setSession] = useState({
    path: '',
    status: 'loading'
  })

  useEffect(() => {
    const path = location.pathname
    const controller = new AbortController()
    fetch(`${API_URL}/adminDashboard`, {
      credentials: 'include',
      signal: controller.signal
    })
      .then((response) => {
        let status = 'error'
        if (response.ok) {
          status = 'loggedIn'
        } else if (response.status === 401 || response.status === 404) {
          status = 'loggedOut'
        }
        setSession({ path, status })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setSession({ path, status: 'error' })
        }
      })
    return () => controller.abort()
  }, [location.pathname])
  if (session.path !== location.pathname || session.status === 'loading') {
    return <p>Checking login...</p>
  }
  if (session.status === 'error') {
    return <p role="alert">Server connection failed. Try again.</p>
  }
  if (guestOnly && session.status === 'loggedIn') {
    return <Navigate to="/adminDashboard" replace />
  }
  if (!guestOnly && session.status === 'loggedOut') {
    return <Navigate to="/adminLogin" replace />
  }
  return children
}