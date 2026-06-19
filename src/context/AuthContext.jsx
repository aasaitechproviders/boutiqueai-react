import { createContext, useContext, useState, useEffect } from 'react'
import { apiFetch, getToken, clearToken } from '../utils/api'

const AuthContext = createContext(null)

export const PLAN_LABELS = {
  free:       '🆓 Free',
  standard:   '⚡ Standard',
  pro:        '🚀 Pro Store',
  business:   '🏢 Business',
  small:      '🌱 Small',
  medium:     '🌿 Medium',
  enterprise: '🏢 Enterprise',
  starter:    '🆓 Free',
  grower:     '🌱 Small',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) { setLoading(false); return }
    apiFetch('/auth/me').then(data => {
      if (data && (data.email || data.name)) setUser(data)
      else if (data && !data.success && !getToken()) setUser(null)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const logout = () => { clearToken(); setUser(null); window.location.href = '/login' }
  const refreshUser = async () => {
    const data = await apiFetch('/auth/me')
    if (data && (data.email || data.name)) setUser(data)
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
