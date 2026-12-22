import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sidebar } from '../components/sidebar'

const API_URL = 'http://localhost:3001'
const SEEN_REQUESTS_KEY = 'seenBookingRequestIds'

const formatDate = (date) => new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00.000Z`))
const formatTime = (time) => {
  const [hour, minute] = time.split(':').map(Number)
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')}${hour >= 12 ? 'pm' : 'am'}`
}

const Notification = () => {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [workingId, setWorkingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadRequests = useCallback(async () => {
    setError('')
    try {
      const response = await fetch(`${API_URL}/adminDashboard/booking-requests`, { credentials: 'include' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not load booking requests.')
      setRequests(data)
      const seenIds = new Set(JSON.parse(window.localStorage.getItem(SEEN_REQUESTS_KEY) || '[]'))
      data.forEach((request) => seenIds.add(request._id))
      window.localStorage.setItem(SEEN_REQUESTS_KEY, JSON.stringify([...seenIds]))
      window.dispatchEvent(new Event('booking-requests-seen'))
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadRequests() }, [loadRequests])

  const reviewRequest = async (request, action) => {
    setWorkingId(request._id)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`${API_URL}/adminDashboard/booking-requests/${request._id}/${action}`, { method: 'PATCH', credentials: 'include' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not update request.')
      setNotice(action === 'approve' ? 'Booking approved. The slot is now reserved.' : 'Request rejected.')
      await loadRequests()
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setWorkingId('')
    }
  }
  return (
    <div className="container">
      <Sidebar />
      <div className="wrapper">
        <div className="notification-heading">
          <div><p className="availability-eyebrow">ADMIN</p><h1>Booking requests</h1><p>Review requests for available class slots.</p></div>
          <Link to="/adminDashboard" className="notification-back"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" /></svg></Link>
        </div>
        {error && (
          <div className="messageBox" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
            <p>{error}</p>
          </div>
        )}
        {notice && (
          <div className="messageBox" role="status">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /> <polyline points="22 4 12 14.01 9 11.01" /></svg>
            <p>{notice}</p>
          </div>
        )}
        {loading ? <p className="availability-empty">Loading requests…</p> : requests.length === 0 ? (
          <p className="availability-empty">No pending booking requests.</p>
        ) : (
          <div className="notification-list">
            {requests.map((request) => (
              <article className="notification-card" key={request._id}>
                <div className="notification-card__top"><div><h2>{request.purpose}</h2><p>{request.requesterName} · {request.requesterRole}</p></div><span className="notification-status">Pending</span></div>
                <div className="notification-details"><span>{formatDate(request.date)}</span><span>Room {request.room?.roomNumber || 'Unknown'}</span><span>{formatTime(request.startTime)} – {formatTime(request.endTime)}</span></div>
                {request.room?.name && <p className="availability-slot__room-name">{request.room.name}</p>}
                <div className="notification-actions"><button type="button" className="notification-actions__reject" onClick={() => reviewRequest(request, 'reject')} disabled={Boolean(workingId)}>{workingId === request._id ? 'Please wait…' : 'Reject'}</button><button type="button" className="notification-actions__approve" onClick={() => reviewRequest(request, 'approve')} disabled={Boolean(workingId)}>{workingId === request._id ? 'Please wait…' : 'Approve booking'}</button></div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Notification
