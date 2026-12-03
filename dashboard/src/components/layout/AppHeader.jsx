import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../../auth/useAuth.js'
import { fetchHealth, fetchWhatsAppStatus } from '../../services/dashboardData.js'

function AppHeader({ menuOpen, onMenuToggle }) {
  const { owner, logout } = useAuth()
  const initials = owner?.name?.trim().slice(0, 1).toUpperCase() || 'M'
  const [systems, setSystems] = useState({ whatsapp: 'unknown', ollama: 'unknown', stt: 'unknown' })

  useEffect(() => {
    let active = true
    const refresh = async () => {
      const [healthResult, waResult] = await Promise.allSettled([fetchHealth(), fetchWhatsAppStatus()])
      if (!active) return
      setSystems({
        whatsapp: waResult.status === 'fulfilled' ? waResult.value.state?.toLowerCase() : 'down',
        ollama: healthResult.status === 'fulfilled' ? healthResult.value.ollama : 'down',
        stt: healthResult.status === 'fulfilled' ? healthResult.value.stt : 'down',
      })
    }
    refresh(); const timer = window.setInterval(refresh, 15000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  return (
    <header className="flex h-16 items-center justify-between border-b border-line bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-3 xl:flex" aria-label="Local service status">{[['WhatsApp', systems.whatsapp], ['Ollama', systems.ollama], ['STT', systems.stt]].map(([label, status]) => <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted" key={label}><i className={`size-2 rounded-full ${status === 'ready' || status === 'connected' ? 'bg-lena' : status === 'qr' ? 'bg-pending' : 'bg-dena'}`} /><span>{label}</span></span>)}</div>
        <button type="button" onClick={onMenuToggle} className="grid size-10 place-items-center rounded-md border border-line text-ink lg:hidden" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
        <div className="hidden sm:block"><p className="text-xs font-semibold text-muted">Munim AI</p><p className="text-sm font-bold text-ink">Owner dashboard</p></div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block"><p className="text-sm font-bold text-ink">{owner?.name || 'Shop Owner'}</p><p className="text-[10px] text-muted">Owner account</p></div>
        <span className="grid size-9 place-items-center rounded-full bg-primary text-xs font-bold text-white" aria-label={owner?.name || 'Owner'}>{initials}</span>
        <button type="button" onClick={logout} className="h-9 rounded-md border border-line px-3 text-xs font-bold text-muted hover:bg-[#f8f6ef] hover:text-ink">Sign out</button>
      </div>
    </header>
  )
}

export default AppHeader
