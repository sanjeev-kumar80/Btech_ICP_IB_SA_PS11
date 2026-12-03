import { useEffect, useState } from 'react'
import api from '../services/api.js'
import { AuthContext } from './AuthContextStore.js'
import { mockOwner, USE_MOCK_DATA } from '../services/mockData.js'

const TOKEN_KEY = 'munim.accessToken'
const OWNER_KEY = 'munim.owner'
function readOwner() {
  try {
    return JSON.parse(localStorage.getItem(OWNER_KEY) || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [owner, setOwner] = useState(readOwner)

  useEffect(() => {
    const clearSession = () => {
      setToken(null)
      setOwner(null)
    }
    window.addEventListener('munim:unauthorized', clearSession)
    return () => window.removeEventListener('munim:unauthorized', clearSession)
  }, [])

  async function login(credentials) {
    if (USE_MOCK_DATA) {
      const accessToken = 'munim-mock-access-token'
      localStorage.setItem(TOKEN_KEY, accessToken)
      localStorage.setItem(OWNER_KEY, JSON.stringify(mockOwner))
      setToken(accessToken)
      setOwner(mockOwner)
      return
    }
    const { data } = await api.post('/auth/login', credentials)
    localStorage.setItem(TOKEN_KEY, data.accessToken)
    localStorage.setItem(OWNER_KEY, JSON.stringify(data.owner))
    setToken(data.accessToken)
    setOwner(data.owner)
  }

  async function setup(details) {
    if (USE_MOCK_DATA) {
      const owner = { ...mockOwner, name: details.name, email: details.email }
      const accessToken = 'munim-mock-access-token'
      localStorage.setItem(TOKEN_KEY, accessToken)
      localStorage.setItem(OWNER_KEY, JSON.stringify(owner))
      setToken(accessToken)
      setOwner(owner)
      return
    }
    const { data } = await api.post('/auth/setup', details)
    localStorage.setItem(TOKEN_KEY, data.accessToken)
    localStorage.setItem(OWNER_KEY, JSON.stringify(data.owner))
    setToken(data.accessToken)
    setOwner(data.owner)
  }

  async function updateProfile(changes) {
    if (USE_MOCK_DATA) {
      const updated = { ...owner, ...changes }
      Object.assign(mockOwner, changes)
      localStorage.setItem(OWNER_KEY, JSON.stringify(updated))
      setOwner(updated)
      return updated
    }
    const { data } = await api.patch('/auth/me', changes)
    localStorage.setItem(OWNER_KEY, JSON.stringify(data))
    setOwner(data)
    return data
  }

  async function changePassword(passwords) {
    if (USE_MOCK_DATA) return
    const { data } = await api.patch('/auth/me/password', passwords)
    localStorage.setItem(TOKEN_KEY, data.accessToken)
    localStorage.setItem(OWNER_KEY, JSON.stringify(data.owner))
    setToken(data.accessToken)
    setOwner(data.owner)
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(OWNER_KEY)
    setToken(null)
    setOwner(null)
  }

  return <AuthContext.Provider value={{ token, owner, login, setup, updateProfile, changePassword, logout }}>{children}</AuthContext.Provider>
}
