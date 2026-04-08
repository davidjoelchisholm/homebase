import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { HouseholdProvider, useHousehold } from './context/HouseholdContext'

import AppShell from './components/layout/AppShell'
import Login from './components/auth/Login'
import Signup from './components/auth/Signup'
import InviteAccept from './components/auth/InviteAccept'
import HouseholdSetup from './components/household/HouseholdSetup'

import CalendarPage from './pages/CalendarPage'
import TasksPage from './pages/TasksPage'
import HouseholdPage from './pages/HouseholdPage'
import ProfilePage from './pages/ProfilePage'

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full" />
    </div>
  )
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  return children
}

function RequireHousehold({ children }) {
  const { household, loading } = useHousehold()
  if (loading) return <LoadingScreen />
  if (!household) return <Navigate to="/setup" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/invite/:token" element={<InviteAccept />} />

      {/* Auth-required, household setup */}
      <Route
        path="/setup"
        element={
          <RequireAuth>
            <HouseholdProvider>
              <HouseholdSetup />
            </HouseholdProvider>
          </RequireAuth>
        }
      />

      {/* Auth + household required — all main app routes */}
      <Route
        element={
          <RequireAuth>
            <HouseholdProvider>
              <RequireHousehold>
                <AppShell />
              </RequireHousehold>
            </HouseholdProvider>
          </RequireAuth>
        }
      >
        <Route path="/" element={<CalendarPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/household" element={<HouseholdPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Fallback */}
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
