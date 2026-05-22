import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { getSession } from './lib/storage'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import LogCredit from './pages/LogCredit'
import LogIOU from './pages/LogIOU'
import Feed from './pages/Feed'
import Settings from './pages/Settings'
import Layout from './components/Layout'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const session = getSession()
  if (!session) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/log" element={<LogCredit />} />
          <Route path="/iou" element={<LogIOU />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
