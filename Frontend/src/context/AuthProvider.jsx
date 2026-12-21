import { useEffect, useRef, useState } from 'react'
import { AuthContext } from './AuthContext'
import { getMe } from '@/service/auth.service'

function AuthProvider({ children }) {
  const [user, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const sessionVersion = useRef(0)

  function invalidateSessionChecks() {
    sessionVersion.current++
  }

  function setUser(nextUser) {
    invalidateSessionChecks()
    setCurrentUser(nextUser)
    setLoading(false)
  }

  useEffect(() => {
    async function restoreSession() {
      const version = ++sessionVersion.current
      setLoading(true)
      setCurrentUser(null)

      try {
        const response = await getMe()
        if (version === sessionVersion.current) {
          setCurrentUser(response.data.user)
        }
      } catch (error) {
        if (version === sessionVersion.current && error.response?.status !== 401) {
          console.error('Could not restore the session.')
        }
      } finally {
        if (version === sessionVersion.current) setLoading(false)
      }
    }

    function handleStorage(event) {
      if (event.newValue === null) return

      if (event.key === 'sweety:login') restoreSession()
      if (event.key === 'sweety:logout') setUser(null)
    }

    window.addEventListener('storage', handleStorage)
    restoreSession()

    return () => {
      invalidateSessionChecks()
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
