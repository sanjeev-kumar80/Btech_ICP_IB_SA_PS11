import { ArrowLeft, Clock3, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../components/landing/Navbar.jsx'
import Footer from '../components/landing/Footer.jsx'
import FeedbackForm from '../components/landing/FeedbackForm.jsx'
import './landing.css'

export default function ContactPage() {
  return <div className="landing-page contact-page min-h-screen">
    <Navbar />
    <main className="contact-main">
      <Link className="contact-back" to="/"><ArrowLeft size={15} /> Back to Munim AI</Link>
      <section className="contact-hero"><p className="eyebrow"><span className="eyebrow-dot" /> Contact and feedback</p><h1>We’re listening.</h1><p>Ask a question, report a problem or suggest what your shop needs next. Your message is securely saved for the project owner to review.</p></section>
      <div className="contact-layout">
        <section className="contact-form-card"><div className="contact-card-heading"><span><MessageSquareText size={20} /></span><div><h2>Send us a message</h2><p>Most useful messages include the page and steps where a problem happened.</p></div></div><FeedbackForm /></section>
        <aside className="contact-aside"><article><span><Clock3 size={18} /></span><h2>What happens next?</h2><p>Your message goes to the owner dashboard inbox. The project team can review it and update its status there.</p></article><article><span><ShieldCheck size={18} /></span><h2>Keep private data private</h2><p>Don’t send passwords, WhatsApp verification codes or customer balance details through this form.</p></article><article className="contact-aside-note"><p>Need the owner dashboard?</p><Link to="/" className="contact-inline-link">Return to the product overview <ArrowLeft size={13} className="contact-link-arrow" /></Link></article></aside>
      </div>
    </main>
    <Footer />
  </div>
}
