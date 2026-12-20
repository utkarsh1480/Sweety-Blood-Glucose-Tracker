import { useEffect, useLayoutEffect, useState } from 'react'
import { ThemeContext } from './ThemeContext'

const storageKey = 'sweety:theme'

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage may be blocked by the browser.
  }
  return 'system'
}

function ThemeProvider({ children }) {
  const [theme, setCurrentTheme] = useState(getSavedTheme)

  function setTheme(nextTheme) {
    setCurrentTheme(nextTheme)
    try {
      localStorage.setItem(storageKey, nextTheme)
    } catch {
      console.warn('Theme changed for this tab only. Browser storage is unavailable.')
    }
  }

  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')

    function applyTheme() {
      const dark = theme === 'dark' || (theme === 'system' && system.matches)
      document.documentElement.classList.toggle('dark', dark)
    }

    applyTheme()
    if (theme === 'system') {
      system.addEventListener('change', applyTheme)
      return () => system.removeEventListener('change', applyTheme)
    }
  }, [theme])

  // Read changes from other tabs without writing them back.
  useEffect(() => {
    function syncTheme(event) {
      if (event.key === storageKey || event.key === null) {
        setCurrentTheme(getSavedTheme())
      }
    }

    window.addEventListener('storage', syncTheme)
    return () => window.removeEventListener('storage', syncTheme)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export default ThemeProvider
