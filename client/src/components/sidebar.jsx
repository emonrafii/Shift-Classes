import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const API_URL = 'http://localhost:3001'
const SEEN_REQUESTS_KEY = 'seenBookingRequestIds'

const getSeenRequestIds = () => {
  try { return JSON.parse(window.localStorage.getItem(SEEN_REQUESTS_KEY) || '[]') } catch { return [] }
}

export const Sidebar = ({ user = null, onLogout }) => {
  const [admin, setAdmin] = useState(user)
  const [profileOpen, setProfileOpen] = useState(false)
  const [hasNewRequests, setHasNewRequests] = useState(false)
  const profileRef = useRef(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const loadNewRequests = async () => {
      try {
        const response = await fetch(`${API_URL}/adminDashboard/booking-requests`, { credentials: 'include' })
        if (!response.ok) return
        const requests = await response.json()
        if (active) setHasNewRequests(requests.some((request) => !getSeenRequestIds().includes(request._id)))
      } catch (error) {
        // Keep the sidebar usable if the notification request cannot be checked.
      }
    }
    const refresh = () => {
      if (document.visibilityState === 'visible') loadNewRequests()
    }
    loadNewRequests()
    const intervalId = window.setInterval(refresh, 2000)
    window.addEventListener('booking-requests-seen', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('booking-requests-seen', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  useEffect(() => {
    if (user) {
      setAdmin(user)
      return
    }
    const loadAdmin = async () => {
      try {
        const response = await fetch(`${API_URL}/adminDashboard`, {
          credentials: 'include'
        })
        if (!response.ok) return
        const data = await response.json()
        if (data.admin) setAdmin(data.admin)
      } catch (error) {
        console.error('Could not load admin profile:', error)
      }
    }
    loadAdmin()
  }, [user])
  useEffect(() => {
    if (!profileOpen) return
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [profileOpen])
  const handleLogout = async () => {
    if (onLogout) {
      await onLogout()
      return
    }
    try {
      await fetch(`${API_URL}/admin/logout`, {
        method: 'POST',
        credentials: 'include'
      })
    } finally {
      navigate('/adminLogin', { replace: true })
    }
  }
  return (
    <div className="sidebar">
      <div className="topBar" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem'}}>
        <div className="logo">
          <Link to="/adminDashboard">
            <img src="/icon.svg" alt="Logo" />
          </Link>
        </div>
        <ul className="sidebarMenu">
          <li className={`sidebarItem ${pathname === '/adminDashboard/room' ? 'active' : ''}`} data-label="Room">
            <Link to="/adminDashboard/room" className="icon-btn" aria-label="Room"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 4.5C2 3.67157 2.67157 3 3.5 3H20.5C21.3284 3 22 3.67157 22 4.5V14.5C22 15.3284 21.3284 16 20.5 16H3.5C2.67157 16 2 15.3284 2 14.5V4.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M9 21L12 16L15 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="8.5" r="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 12.5C8.8 11.6 10.3 11.5 12 11.5C13.7 11.5 15.2 11.6 16 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></Link>
          </li>
          <li className={`sidebarItem ${pathname === '/adminDashboard/routine' ? 'active' : ''}`} data-label="Routine">
            <Link to="/adminDashboard/routine" className="icon-btn" aria-label="Routine"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 19H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M4 15H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M5 11L19 7L17 4L3 8L5 11Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 11.5V15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M18 7.5V11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></Link>
          </li>
          <li className={`sidebarItem ${pathname === '/adminDashboard/notification' ? 'active' : ''}`} data-label="Notifications">
            <Link to="/adminDashboard/notification" className={`icon-btn ${hasNewRequests ? 'has-new-notification' : ''}`} aria-label={hasNewRequests ? 'Notifications, new requests' : 'Notifications'}><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M10 21h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></Link>
          </li>
        </ul>
      </div>
      <ul className="sidebarMenu">
        <li className="sidebarItem" data-label="Admin" ref={profileRef}>
          <button type="button" className="icon-btn" aria-label="Admin" onClick={() => setProfileOpen((prev) => !prev)}>A</button>
          {profileOpen && (
            <div className="profileBox">
              <div className="profileTop" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                <div style={{width: '3rem', height: '3rem', flexShrink: 0, borderRadius: '50%', background: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center'}} >
                  <h4>A</h4>
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h4>{admin?.name || 'User'}</h4>
                  <p>{admin?.email || ''}</p>
                </div>
              </div>
              <button type="button" onClick={handleLogout}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg> Logout</button>
            </div>
          )}
        </li>
      </ul>
    </div>
  )
}
