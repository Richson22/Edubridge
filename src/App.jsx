import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { AuthProvider } from './AuthContext'
import Admin from './Pages/Admin'
import AuthPage from './Pages/AuthPage'
import Dashboard from './Pages/Dashboard'
import Landingpage from './Pages/Landingpage'
import PasswordRecoveryPage from './Pages/PasswordRecoveryPage'
import BrandLoader from './components/BrandLoader'
import { useAuth } from './useAuth'

function RequireUser({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return null
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
  }

  return children
}

function StudentDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    let message
    try {
      await logout()
    } catch (error) {
      message = `You are signed out locally, but the server could not confirm it: ${error.message}`
    }
    navigate('/login', { replace: true, state: message ? { message } : null })
  }

  return <Dashboard user={user} onLogout={handleLogout} />
}

function AdminDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    let message
    try {
      await logout()
    } catch (error) {
      message = `You are signed out locally, but the server could not confirm it: ${error.message}`
    }
    navigate('/login', { replace: true, state: message ? { message } : null })
  }

  return <Admin admin={user} onLogout={handleLogout} />
}

function AppRoutes() {
  const { loading } = useAuth()

  if (loading) return <BrandLoader />

  return (
    <Routes>
      <Route path="/" element={<Landingpage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<PasswordRecoveryPage mode="request" />} />
      <Route path="/reset-password" element={<PasswordRecoveryPage mode="reset" />} />
      <Route
        path="/dashboard"
        element={
          <RequireUser role="student">
            <StudentDashboard />
          </RequireUser>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireUser role="admin">
            <AdminDashboard />
          </RequireUser>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
