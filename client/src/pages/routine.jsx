import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sidebar } from '../components/sidebar'
import { InputBox } from '../components/inputBox'
import { Btn } from '../components/btn'

const API_URL = 'http://localhost:3001'
const DAYS = [
  { value: 'SAT', label: 'Saturday' },
  { value: 'SUN', label: 'Sunday' },
  { value: 'MON', label: 'Monday' },
  { value: 'TUE', label: 'Tuesday' },
  { value: 'WED', label: 'Wednesday' },
  { value: 'THU', label: 'Thursday' },
  { value: 'FRI', label: 'Friday' },
]

const emptyForm = { room: '', dayOfWeek: 'SAT', className: '', startTime: '', endTime: '' }

const Routine = () => {
  const [rooms, setRooms] = useState([])
  const [routines, setRoutines] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    setError('')
    try {
      const [roomResponse, routineResponse] = await Promise.all([
        fetch(`${API_URL}/adminDashboard/rooms`, { credentials: 'include' }),
        fetch(`${API_URL}/adminDashboard/routines`, { credentials: 'include' })
      ])
      const [roomData, routineData] = await Promise.all([
        roomResponse.json(),
        routineResponse.json()
      ])
      if (!roomResponse.ok) throw new Error(roomData.message || 'Could not load rooms.')
      if (!routineResponse.ok) throw new Error(routineData.message || 'Could not load routines.')
      setRooms(roomData)
      setRoutines(routineData)
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    const editing = Boolean(editingId)
    try {
      const response = await fetch(`${API_URL}/adminDashboard/routines${editing ? `/${editingId}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...form, className: form.className.trim() })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not save routine.')
      resetForm()
      setNotice(editing ? 'Routine updated.' : 'Routine added.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setSaving(false)
    }
  }

  const startEditing = (routine) => {
    setEditingId(routine._id)
    setForm({
      room: routine.room?._id || '',
      dayOfWeek: routine.dayOfWeek,
      className: routine.className,
      startTime: routine.startTime,
      endTime: routine.endTime
    })
    setNotice('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (routine) => {
    if (!window.confirm(`Delete ${routine.className} from the weekly routine?`)) return
    setError('')
    setNotice('')
    try {
      const response = await fetch(`${API_URL}/adminDashboard/routines/${routine._id}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not delete routine.')
      if (editingId === routine._id) resetForm()
      setNotice('Routine deleted.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    }
  }

  const sortedRoutines = [...routines].sort((a, b) => {
    const dayOrder = DAYS.findIndex((day) => day.value === a.dayOfWeek) -
      DAYS.findIndex((day) => day.value === b.dayOfWeek)
    return dayOrder || a.startTime.localeCompare(b.startTime)
  })

  return (
    <div className="container">
      <Sidebar />
      <div className="wrapper">
        {error && (
          <div className="messageBox">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
            <p>{error}</p>
          </div>
        )}
        {notice && (
          <div className="messageBox">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /> <polyline points="22 4 12 14.01 9 11.01" /></svg>
            <p>{notice}</p>
          </div>
        )}
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Weekly Routine</h2>
          <Link to="/adminDashboard"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" /></svg></Link>
        </div>

        <div className="roomPanel">
          <h2>{editingId ? 'Edit routine' : 'Add a class to the routine'}</h2>
          <p>Add the classes that regularly occupy each room. This schedule repeats every week.</p>
          {rooms.length === 0 && !loading ? (
            <p>Add a room before creating a routine. <Link to="/adminDashboard/room">Manage rooms</Link></p>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="inputBox">
                <label htmlFor="room">Room</label>
                <select id="room" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} required>
                  <option value="">Select a room</option>
                  {rooms.map((room) => (
                    <option value={room._id} key={room._id}>Room {room.roomNumber}{room.name ? ` · ${room.name}` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="inputBox">
                <label htmlFor="dayOfWeek">Day</label>
                <select id="dayOfWeek" value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>
                  {DAYS.map((day) => <option value={day.value} key={day.value}>{day.label}</option>)}
                </select>
              </div>
              <InputBox type="text" id="className" name="className" label="Class name" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder="e.g. Physics" required />
              <InputBox type="time" id="startTime" name="startTime" label="Start time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
              <InputBox type="time" id="endTime" name="endTime" label="End time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
              <Btn type="submit" loading={saving} loadingText="Saving…" disabled={rooms.length === 0} value={editingId ? 'Save changes' : 'Add to routine'} />
              {editingId && <Btn type="button" value="Cancel" onClick={resetForm} />}
            </form>
          )}
        </div>
        <div className="roomPanel">
          <div>
            <h2>Scheduled classes</h2>
          </div>
          {loading ? (
            <p>Loading routines…</p>
          ) : routines.length === 0 ? (
            <p>No classes in the weekly routine yet.</p>
          ) : (
            <table className="roomTable">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Class</th>
                  <th>Room</th>
                  <th>Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedRoutines.map((routine) => {
                  const dayLabel = DAYS.find((day) => day.value === routine.dayOfWeek)?.label || routine.dayOfWeek
                  return (
                    <tr key={routine._id}>
                      <td>{dayLabel}</td>
                      <td>{routine.className}</td>
                      <td>Room {routine.room?.roomNumber || 'Unknown'}</td>
                      <td>{routine.startTime}–{routine.endTime}</td>
                      <td>
                        <div className="roomListActions">
                          <Btn type="button" value={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm640-584-56-56 56 56Zm-141 85-28-29 57 57-29-28Z" /></svg>} onClick={() => startEditing(routine)} />
                          <Btn type="button" value={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z" /></svg>} onClick={() => handleDelete(routine)} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

export default Routine