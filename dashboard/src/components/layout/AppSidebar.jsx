import { AudioLines, BookOpen, ChartNoAxesCombined, CircleUserRound, LayoutDashboard, MessageCircle, MessageSquareText, Settings, Users, WalletCards, WandSparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Contacts', to: '/contacts', icon: Users },
  { label: 'WhatsApp connect', to: '/connect', icon: MessageCircle },
  { label: 'Pending actions', to: '/pending', icon: WalletCards },
  { label: 'Voice log', to: '/voice-log', icon: AudioLines },
  { label: 'Feedback inbox', to: '/feedback', icon: MessageSquareText },
  { label: 'Reports', to: '/reports', icon: ChartNoAxesCombined },
  { label: 'Settings', to: '/settings', icon: Settings },
  { label: 'Profile', to: '/profile', icon: CircleUserRound },
  { label: 'Setup wizard', to: '/setup-wizard', icon: WandSparkles },
]

function AppSidebar({ mobile = false, onNavigate }) {
  return (
    <aside className={`${mobile ? 'flex' : 'hidden'} h-full w-62 flex-col border-r border-line bg-sidebar lg:flex`}>
      <div className="flex h-16 items-center border-b border-line px-5">
        <NavLink to="/" className="flex items-center gap-3 text-primary" onClick={onNavigate}>
          <span className="grid size-9 place-items-center rounded-lg bg-primary-solid text-white"><BookOpen size={18} aria-hidden="true" /></span>
          <span><b className="block text-base leading-none">Munim AI</b><small className="mt-1 block text-[10px] font-semibold text-muted">Voice-Note Khata</small></span>
        </NavLink>
      </div>
      <nav className="grid gap-1 p-3" aria-label="Dashboard navigation">
        {navigation.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) => `flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors ${isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-surface hover:text-ink'}`}
          >
            <Icon size={17} aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto border-t border-line p-4"><p className="text-[11px] leading-5 text-muted">Local-first · Private ledger<br />Every entry remains undoable.</p></div>
    </aside>
  )
}

export default AppSidebar
