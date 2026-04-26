import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Attendance from './pages/Attendance'
import Members from './pages/Members'
import Trainers from './pages/Trainers'
import Schedule from './pages/Schedule'
import Reports from './pages/Reports'
import Requests from './pages/Requests'
import Settings from './pages/Settings'
import MemberProfile from './pages/MemberProfile'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="text-center">
        <div className="font-display text-4xl text-accent mb-4">619</div>
        <div className="text-white/40 text-sm">Loading...</div>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="members" element={<ProtectedRoute roles={['ADMIN','TRAINER']}><Members /></ProtectedRoute>} />
        <Route path="members/:id" element={<ProtectedRoute roles={['ADMIN','TRAINER']}><MemberProfile /></ProtectedRoute>} />
        <Route path="trainers" element={<ProtectedRoute roles={['ADMIN']}><Trainers /></ProtectedRoute>} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="reports" element={<ProtectedRoute roles={['ADMIN','TRAINER']}><Reports /></ProtectedRoute>} />
        <Route path="requests" element={<Requests />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
