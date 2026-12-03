import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Menu, X } from 'lucide-react'
import { dashboardUrl } from '../../lib/links.js'

const navItems = [
  ['How it works', '/#how-it-works'],
  ['Features', '/#features'],
  ['Privacy', '/#privacy'],
  ['Tech', '/#tech'],
  ['Feedback', '/#feedback'],
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <Link className="brand" to="/" aria-label="Munim AI home">
          <span className="brand-icon"><BookOpen size={19} aria-hidden="true" /></span>
          <span>Munim <b>AI</b></span>
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="main-nav-links"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <div className={`nav-links${menuOpen ? ' nav-links-open' : ''}`} id="main-nav-links">
          {navItems.map(([label, href]) => (
            <a href={href} key={href} onClick={closeMenu}>{label}</a>
          ))}
          <Link to="/contact" onClick={closeMenu}>Contact</Link>
          <a className="button button-primary nav-cta" href={dashboardUrl}>Open Dashboard</a>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
