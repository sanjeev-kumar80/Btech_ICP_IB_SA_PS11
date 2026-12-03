import { ArrowUpRight, BookOpen, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dashboardUrl } from '../../lib/links.js'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-about"><Link className="footer-brand" to="/"><span><BookOpen size={17} /></span> Munim AI</Link><p>A practical voice-note khata for busy shop owners. Add entries, check balances and review every proposed change.</p><span className="footer-local"><ShieldCheck size={14} /> Local-first ledger</span></div>
        <nav className="footer-nav" aria-label="Footer product links"><h2>Explore</h2><Link to="/">How Munim works</Link><a href="/#features">Features</a><a href="/#privacy">Privacy</a><a href="/#feedback">Send feedback</a></nav>
        <nav className="footer-nav" aria-label="Footer account links"><h2>Account</h2><a href={dashboardUrl}>Open owner dashboard <ArrowUpRight size={13} /></a><Link to="/contact"><MessageSquareText size={13} /> Contact and help</Link></nav>
      </div>
      <div className="footer-bottom"><p>© {new Date().getFullYear()} Munim AI · Student project</p><p className="disclaimer">Keep your own records too. Not a substitute for accounting or tax advice.</p></div>
    </footer>
  )
}

export default Footer
