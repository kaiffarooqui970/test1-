import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function PrivateRoute() {
  const { isAuthenticated } = useAuth()
  // Fall back to localStorage so navigation right after login isn't blocked
  // by React 18 batched state updates that haven't flushed yet
  const hasToken = !!localStorage.getItem('access_token')
  return (isAuthenticated || hasToken) ? <Outlet /> : <Navigate to="/login" replace />
}
