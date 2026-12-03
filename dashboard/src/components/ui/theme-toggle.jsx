import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../theme/ThemeProvider.jsx'

export function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  return <button type="button" onClick={toggleTheme} className={`grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-ink ${className}`} aria-label={`Switch to ${nextTheme} theme`} title={`Switch to ${nextTheme} theme`}>
    {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
  </button>
}
