import './App.css';
import {Routes, Route, Navigate} from 'react-router-dom'
import Index from './pages/index'
import AdminLogin from './pages/adminLogin'
import AdminDashboard from './pages/adminDashboard'
import Room from './pages/room'
import Routine from './pages/routine'
import Notification from './pages/notification';
import {ProtectedRoute} from './components/protectedRoute'

function App() {
  return (
    <Routes>
      <Route path='/' element={<Index/>}/>
      <Route path='/adminLogin' element={<ProtectedRoute guestOnly><AdminLogin /></ProtectedRoute>}/>
      <Route path='/adminDashboard' element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>}/>
      <Route path='/adminDashboard/room' element={<ProtectedRoute><Room /></ProtectedRoute>}/>
      <Route path='/adminDashboard/routine' element={<ProtectedRoute><Routine /></ProtectedRoute>}/>
      <Route path='/adminDashboard/notification' element={<ProtectedRoute><Notification /></ProtectedRoute>}/>
      <Route path='*' element={<Navigate to='/' replace/>}/>
    </Routes>
  );
}

export default App;