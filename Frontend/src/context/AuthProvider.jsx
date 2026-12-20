import { useEffect, useRef, useState } from 'react'
import { AuthContext } from './AuthContext'
import { getMe } from '@/service/auth.service'

function AuthProvider({ children }) {
  const [user, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const sessionChanged = useRef(false)

  // A slow getMe request should never undo a page's login or logout.
  function setUser(nextUser) {
    sessionChanged.current = true
    setCurrentUser(nextUser)
    setLoading(false)
  }

  useEffect(() => {
    function handleStorage(event) {
      if (event.key === 'sweety:logout' && event.newValue !== null) {
        setUser(null)
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      try {
        const response = await getMe()
        if (!cancelled && !sessionChanged.current) {
          setCurrentUser(response.data.user)
        }
      } catch (error) {
        if (!cancelled && error.response?.status !== 401) {
          console.error('Could not restore the session.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    restoreSession()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
