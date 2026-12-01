import { useEffect, useState } from 'react'
import api from '../services/api.js'
import AuthContext from './authContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(() => !localStorage.getItem('smart-clinic-token'))

  useEffect(() => {
    const token = localStorage.getItem('smart-clinic-token')
    if (!token) return
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('smart-clinic-token')
        setUser(null)
      })
      .finally(() => setReady(true))
  }, [])

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    localStorage.setItem('smart-clinic-token', data.token)
    setUser(data.user)
    return data.user
  }

  const registerAccount = async (details) => {
    const { data } = await api.post('/auth/register', details)
    if (details.role !== 'doctor') {
      await login({ email: details.email, password: details.password, role: 'patient' })
    }
    return data
  }

  const logout = () => {
    localStorage.removeItem('smart-clinic-token')
    setUser(null)
    window.location.assign('/login')
  }

  return <AuthContext.Provider value={{ user, ready, login, registerAccount, logout }}>{children}</AuthContext.Provider>
}
