import { useState, useEffect } from 'react'
import { Sidebar } from '../components/sidebar'

const API_URL = 'http://localhost:3001'

const AdminDashboard = () => {
  const [admin, setAdmin] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await fetch(`${API_URL}/adminDashboard`, {
          credentials: 'include'
        })
        const data = await response.json()
        if (!response.ok) {
          setError(data.message || 'Could not load dashboard.')
          return
        }
        setAdmin(data.admin)
      } catch (error) {
        setError('Could not connect to the server.')
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [])

  return (
    <div className="container" style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
      <Sidebar/>
      <div className="wrapper">
        {loading && <p>Loading dashboard...</p>}
        {!loading && error && <p role="alert">{error}</p>}
        {!loading && admin && (
        <h4>Welcome {admin.name} </h4>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard