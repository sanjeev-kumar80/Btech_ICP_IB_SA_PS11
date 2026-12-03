import { useState } from 'react'
import { ArrowRight, Check, LoaderCircle } from 'lucide-react'

const initialForm = { name: '', email: '', category: 'suggestion', message: '', website: '' }

export default function FeedbackForm({ compact = false }) {
  const [form, setForm] = useState(initialForm)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setSent(false)
    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
      const response = await fetch(`${apiBase}/feedback`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error?.message || 'Message could not be sent. Please try again.')
      setForm(initialForm); setSent(true)
    } catch (requestError) { setError(requestError.message || 'Connection failed. Please try again.') }
    finally { setBusy(false) }
  }

  return <form className={`feedback-form${compact ? ' feedback-form-compact' : ''}`} onSubmit={submit}>
    <div className="feedback-fields">
      <label>Your name<input required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Name" /></label>
      <label>Email<input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
      <label className="feedback-category">What is this about?<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="suggestion">Suggestion</option><option value="issue">Report a problem</option><option value="question">Question</option><option value="other">Something else</option></select></label>
      <label className="feedback-message">Your message<textarea required minLength={10} maxLength={3000} rows={compact ? 4 : 6} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Tell us what would make Munim more useful for your shop…" /><span>{form.message.length}/3000</span></label>
      <label className="feedback-trap" aria-hidden="true" tabIndex="-1">Leave this field empty<input tabIndex="-1" autoComplete="off" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} /></label>
    </div>
    <div className="feedback-submit-row">{error && <p className="feedback-error" role="alert">{error}</p>}{sent && <p className="feedback-success" role="status"><Check size={16} /> Thanks — we received your message.</p>}<button className="button button-primary feedback-submit" type="submit" disabled={busy}>{busy ? <><LoaderCircle className="feedback-spinner" size={16} /> Sending…</> : <>Send feedback <ArrowRight size={16} /></>}</button></div>
  </form>
}
