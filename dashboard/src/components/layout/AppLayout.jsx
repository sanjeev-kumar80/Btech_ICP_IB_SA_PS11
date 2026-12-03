import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import AppHeader from './AppHeader.jsx'
import AppSidebar from './AppSidebar.jsx'

function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <AppSidebar />
      {menuOpen && (
        <>
          <button type="button" className="fixed inset-0 z-40 bg-ink/30 lg:hidden" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden"><AppSidebar mobile onNavigate={() => setMenuOpen(false)} /></div>
        </>
      )}
      <div className="min-w-0">
        <AppHeader menuOpen={menuOpen} onMenuToggle={() => setMenuOpen((open) => !open)} />
        <main className="mx-auto w-full max-w-295 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}

export default AppLayout
