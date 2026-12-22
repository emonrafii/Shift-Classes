import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sidebar } from '../components/sidebar'
import { InputBox } from '../components/inputBox'
import { Btn } from '../components/btn'

const API_URL = 'http://localhost:3001'

const Room = () => {
  const [rooms, setRooms] = useState([])
  const [roomNumber, setRoomNumber] = useState('')
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadRooms = useCallback(async () => {
    setError('')
    try {
      const response = await fetch(`${API_URL}/adminDashboard/rooms`, {
        credentials: 'include'
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not load rooms.')
      setRooms(data)
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRooms()
  }, [loadRooms])

  const resetForm = () => {
    setRoomNumber('')
    setName('')
    setEditingId(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    const editing = Boolean(editingId)
    try {
      const response = await fetch(`${API_URL}/adminDashboard/rooms${editing ? `/${editingId}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ roomNumber: roomNumber.trim(), name: name.trim() })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not save room.')
      resetForm()
      setNotice(editing ? 'Room updated.' : 'Room added.')
      await loadRooms()
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      setSaving(false)
    }
  }

  const startEditing = (room) => {
    setEditingId(room._id)
    setRoomNumber(room.roomNumber)
    setName(room.name || '')
    setNotice('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (room) => {
    if (!window.confirm(`Delete room ${room.roomNumber}?`)) return
    setError('')
    setNotice('')
    try {
      const response = await fetch(`${API_URL}/adminDashboard/rooms/${room._id}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not delete room.')
      if (editingId === room._id) resetForm()
      setNotice(`Room ${room.roomNumber} deleted.`)
      await loadRooms()
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    }
  }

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Rooms</h2>
          <Link to="/adminDashboard"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" /></svg></Link>
        </div>
        <div className="roomPanel">
          <h2>{editingId ? 'Edit room' : 'Add a room'}</h2>
          <p>Add rooms here, then use them when setting up the weekly routine.</p>
          <form onSubmit={handleSubmit}>
            <InputBox type="text" id="roomno" label="Room No" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="e.g. 308" required />
            <InputBox type="text" id="name" label="Room Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Science Lab" />
            <Btn type="submit" loading={saving} loadingText="Saving…" value={editingId ? 'Save changes' : 'Add room'} />
            {editingId && <Btn type="button" value="Cancel" onClick={resetForm} />}
          </form>
        </div>

        <div className="roomPanel">
          <div>
            <h2>All rooms</h2>
          </div>
          {loading ? (
            <p>Loading rooms…</p>
          ) : rooms.length === 0 ? (
            <p>No rooms yet. Add your first room above.</p>
          ) : (
            <table className="roomTable">
              <thead>
                <tr>
                  <th>Room No</th>
                  <th>Room Name</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room._id}>
                    <td>Room {room.roomNumber}</td>
                    <td>{room.name || '—'}</td>
                    <td>
                      <div className="roomListActions">
                        <Btn type="button" value={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm640-584-56-56 56 56Zm-141 85-28-29 57 57-29-28Z" /></svg>} onClick={() => startEditing(room)} />
                        <Btn type="button" value={<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z" /></svg>} onClick={() => handleDelete(room)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

export default Room