import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { InputBox } from '../components/inputBox'
import { SubmitBtn } from '../components/submitBtn'

const API_URL = 'http://localhost:3001'

const AdminLogin = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.message || 'Login failed. Please check your details.')
        return
      }
      navigate('/adminDashboard', { replace: true })
    } catch (error) {
      setError('Could not connect to the server. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="container">
      <div className="wrapper">
        <div className="content">
          <div className="logo">
            <Link to='/'><img src="/icon.svg" style={{width: '2.5rem'}} alt="Logo" /></Link>
          </div>
          <div className="text">
            <h2>Driver Login</h2>
            <p>Welcome! Please sign in to continue.</p>
          </div>
          <form onSubmit={handleSubmit}>
            {error && (
              <div className='messageBox'>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /> <line x1="12" y1="8" x2="12" y2="12" /> <line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                <p role="alert">{error}</p>
              </div>
            )}
            <InputBox type='email' id='email' label='Email Address' value={email} onChange={(e)=>setEmail(e.target.value)} placeholder='john@example.com' required/>
            <InputBox type='password' id='password' label='Password' value={password} onChange={(e)=>setPassword(e.target.value)} placeholder='••••••••' required/>
            <SubmitBtn value='Login'/>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin