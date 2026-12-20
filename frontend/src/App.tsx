import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context/auth/useAuth'
import './App.css'

function App() {
  const { logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!location.state?.logoutRequested) return
    logout()
    navigate(location.pathname + location.search + location.hash, { replace: true, state: null })
  }, [location, logout, navigate])

  return <div className="app"><Outlet /></div>
}

export default App
