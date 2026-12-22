import { useCallback, useEffect, useMemo, useState } from 'react'
import {Link} from 'react-router-dom'

const API_URL = 'http://localhost:3001'

const DAY_NAMES = {
  SAT: 'Saturday',
  SUN: 'Sunday',
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
}
const getDhakaDate = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const getPart = (type) => parts.find((part) => part.type === type)?.value
  return `${getPart('year')}-${getPart('month')}-${getPart('day')}`
}
const addDays = (dateString, amount) => {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}
const getSaturday = (dateString) => {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  const daysSinceSaturday = (date.getUTCDay() + 1) % 7
  return addDays(dateString, -daysSinceSaturday)
}
const formatDate = (dateString, options) =>
  new Intl.DateTimeFormat('en', {
    timeZone: 'UTC',
    ...options,
  }).format(new Date(`${dateString}T00:00:00.000Z`))

const formatTime = (timeString) => {
  const [hour, minute] = timeString.split(':').map(Number)
  const suffix = hour >= 12 ? 'pm' : 'am'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${String(minute).padStart(2, '0')}${suffix}`
}

const Index = () => {
  const initialWeek = useMemo(() => getSaturday(getDhakaDate()), [])
  const [weekStart, setWeekStart] = useState(initialWeek)
  const [selectedDate, setSelectedDate] = useState(initialWeek)
  const [week, setWeek] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [requestForm, setRequestForm] = useState({ requesterName: '', requesterRole: 'student', purpose: '' })
  const [requestLoading, setRequestLoading] = useState(false)
  const [requestMessage, setRequestMessage] = useState('')
  const [requestError, setRequestError] = useState('')

  const loadAvailability = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/availability?weekStart=${weekStart}`)
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not load available slots.')
      }
      setWeek(data)
    } catch (err) {
      setWeek(null)
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [weekStart])
  useEffect(() => {
    loadAvailability()
  }, [loadAvailability])
  useEffect(() => {
    const refreshAvailability = () => {
      if (document.visibilityState === 'visible') loadAvailability()
    }
    const intervalId = window.setInterval(refreshAvailability, 30000)
    window.addEventListener('focus', refreshAvailability)
    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshAvailability)
    }
  }, [loadAvailability])
  const selectedDay = week?.days.find((day) => day.date === selectedDate)
  const changeWeek = (amount) => {
    const nextWeek = addDays(weekStart, amount * 7)
    setWeekStart(nextWeek)
    setSelectedDate(nextWeek)
  }
  const goToThisWeek = () => {
    const thisSaturday = getSaturday(getDhakaDate())
    setWeekStart(thisSaturday)
    setSelectedDate(thisSaturday)
  }
  const fallbackDays = Array.from({ length: 6 }, (_, index) => {
    const date = addDays(weekStart, index)
    const dayOfWeek = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'][index]
    return { date, dayOfWeek, slots: [] }
  })
  const openRequest = (slot) => {
    setSelectedSlot(slot)
    setRequestMessage('')
    setRequestError('')
  }
  const closeRequest = () => {
    if (requestLoading) return
    setSelectedSlot(null)
    setRequestForm({ requesterName: '', requesterRole: 'student', purpose: '' })
  }
  const submitRequest = async (event) => {
    event.preventDefault()
    setRequestLoading(true)
    setRequestError('')
    setRequestMessage('')
    try {
      const response = await fetch(`${API_URL}/booking-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...requestForm, roomId: selectedSlot.roomId, date: selectedDate, startTime: selectedSlot.startTime, endTime: selectedSlot.endTime })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not send request.')
      setRequestMessage(data.message || 'Request sent to admin for approval.')
      setSelectedSlot(null)
      setRequestForm({ requesterName: '', requesterRole: 'student', purpose: '' })
    } catch (err) {
      setRequestError(err.message || 'Could not connect to the server.')
    } finally {
      setRequestLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="wrapper" style={{padding: '1.5rem 1rem'}}>
      <section className="availabilityShell">
        <div className="logo">
          <Link to='/'><img src="/icon.svg" alt="Logo" /></Link>
        </div>
        <header className="availabilityHeader">
          <div>
            <p className="availability-eyebrow">CLASS ROOM AVAILABILITY</p>
            <h1>Available class slots</h1>
            <p>Choose a day to see which rooms and class periods are free.</p>
          </div>
          <div className="week-controls" aria-label="Choose week">
            <button type="button" onClick={() => changeWeek(-1)} aria-label="Previous week">←</button>
            <button type="button" onClick={goToThisWeek}> This week</button>
            <button type="button" onClick={() => changeWeek(1)} aria-label="Next week">→</button>
          </div>
        </header>
        <div className="week-range" style={{fontSize: '1.2rem'}}>
          {formatDate(weekStart, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
          {' – '}
          {formatDate(week?.weekEnd || addDays(weekStart, 5), {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </div>
        {error && (
          <div className='messageBox' role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /> <line x1="12" y1="8" x2="12" y2="12" /> <line x1="12" y1="16" x2="12.01" y2="16" /></svg>
            <p role="alert">{error}</p>
          </div>
        )}
        <nav className="day-picker" aria-label="Days in selected week">
          {(week?.days || fallbackDays).map((day) => (
            <button type="button" key={day.date} className={ selectedDate === day.date ? 'day-picker__day is-active' : 'day-picker__day' } onClick={() => setSelectedDate(day.date)}>
              <span>{day.dayOfWeek}</span>
              <h3>{formatDate(day.date, { day: 'numeric' })}</h3>
            </button>
          ))}
        </nav>
        <div className="availability-title">
          <span className="availability-dot" />
          <h2> Available for{' '}{DAY_NAMES[selectedDay?.dayOfWeek] || formatDate(selectedDate, { weekday: 'long' })}</h2>
        </div>
        {loading ? (
          <p className="availability-empty">Loading slots…</p>
        ) : !selectedDay || selectedDay.slots.length === 0 ? (
          <p className="availability-empty">No free class slots for this day.</p>
        ) : (
          <div className="availability-slots">
            {selectedDay.slots.map((slot) => (
              <article className="availability-slot" key={`${slot.roomId}-${slot.startTime}`}>
                <div className="availability-slot__top">
                  <h3>Room: {slot.roomNumber}</h3>
                  <button type="button" onClick={() => openRequest(slot)}>Request</button>
                </div>
                <p className="availability-slot__time">
                  {formatTime(slot.startTime)} – {formatTime(slot.endTime)}</p>
                {slot.roomName && (
                  <p className="availability-slot__room-name">{slot.roomName}</p>
                )}
              </article>
            ))}
          </div>
        )}
        {requestMessage && (
          <div className='messageBox'>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <p> {requestMessage}</p>
          </div>
        )}
        {selectedSlot && (
          <div className="request-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeRequest() }}>
            <section className="request-modal__panel" role="dialog" aria-modal="true" aria-labelledby="request-modal-title">
              <button className="request-modal__close" type="button" onClick={closeRequest} aria-label="Close request form">×</button>
              <p className="availability-eyebrow">SLOT REQUEST</p>
              <h2 id="request-modal-title">Request this class slot</h2>
              <p className="request-modal__slot">Room {selectedSlot.roomNumber} · {formatDate(selectedDate, { day: 'numeric', month: 'short', year: 'numeric' })}<br />{formatTime(selectedSlot.startTime)} – {formatTime(selectedSlot.endTime)}</p>
              {requestError && (
                <div className="messageBox" role="alert">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                  <p>{requestError}</p>
                </div>  
              )}
              <form onSubmit={submitRequest}>
                <div className="inputBox"><label htmlFor="requesterName">Your name</label><input id="requesterName" value={requestForm.requesterName} onChange={(event) => setRequestForm({ ...requestForm, requesterName: event.target.value })} required maxLength="100" /></div>
                <div className="inputBox"><label htmlFor="requesterRole">You are a</label><select id="requesterRole" value={requestForm.requesterRole} onChange={(event) => setRequestForm({ ...requestForm, requesterRole: event.target.value })}><option value="student">Student</option><option value="teacher">Teacher</option></select></div>
                <div className="inputBox"><label htmlFor="requestPurpose">Class / purpose</label><input id="requestPurpose" value={requestForm.purpose} onChange={(event) => setRequestForm({ ...requestForm, purpose: event.target.value })} required maxLength="200" placeholder="e.g. Physics study session" /></div>
                <div className="request-modal__actions"><button className="request-modal__cancel" type="button" onClick={closeRequest} disabled={requestLoading}>Cancel</button><button className="request-modal__submit" type="submit" disabled={requestLoading}>{requestLoading ? 'Sending…' : 'Send request'}</button></div>
              </form>
              <p className="request-modal__hint">The slot will be booked after admin approval.</p>
            </section>
          </div>
        )}
      </section>
    </div>
    </div>
  )
}

export default Index
