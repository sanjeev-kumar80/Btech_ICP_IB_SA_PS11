import { MessageSquareHeart, ShieldCheck } from 'lucide-react'
import FeedbackForm from './FeedbackForm.jsx'

export default function FeedbackSection() {
  return <section className="feedback-section section-block" id="feedback">
    <div className="feedback-intro"><p className="eyebrow"><span className="eyebrow-dot" /> Built with shop owners</p><h2>Help us make Munim better.</h2><p>Your suggestions and issue reports go straight to the project inbox. Please don’t include account passwords or private customer ledger details.</p><div className="feedback-promise"><ShieldCheck size={17} /> Only the project owner can review submitted messages.</div></div>
    <div className="feedback-card"><div className="feedback-card-heading"><span><MessageSquareHeart size={19} /></span><div><h3>Send feedback</h3><p>We read every message.</p></div></div><FeedbackForm compact /></div>
  </section>
}
