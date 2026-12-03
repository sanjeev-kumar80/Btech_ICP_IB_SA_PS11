import { useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './ThemeContext.js'

function initialTheme() {
  try {
    const stored = localStorage.getItem('munim.theme')
    if (stored === 'light' || stored === 'dark') return stored
  } catch { /* private browsing can block storage; use the system setting */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    try { localStorage.setItem('munim.theme', theme) } catch { /* theme still works for this session */ }
  }, [theme])

  const value = useMemo(() => ({
    theme,
    toggleTheme: () => setTheme((current) => current === 'dark' ? 'light' : 'dark'),
  }), [theme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
