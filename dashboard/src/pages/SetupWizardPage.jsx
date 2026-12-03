import { useEffect, useState } from 'react'
import { Check, Circle, ExternalLink, RefreshCw, Settings2, WandSparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { connectWhatsApp, fetchHealth, fetchSettings, fetchWhatsAppStatus } from '../services/dashboardData.js'

export default function SetupWizardPage() {
  const [health, setHealth] = useState(null)
  const [whatsapp, setWhatsapp] = useState(null)
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    try { const [settings, wa] = await Promise.all([fetchSettings(), fetchWhatsAppStatus()]); const checks = await fetchHealth(settings.ollamaModel); setHealth(checks); setWhatsapp(wa); setState('ready'); setError('') }
    catch (requestError) { setError(requestError.message || 'Setup status unavailable.'); setState('error') }
  }
  // refresh changes state only after the setup checks complete.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh() }, [])
  async function startWhatsApp() { setBusy(true); setError(''); try { await connectWhatsApp(); await refresh() } catch (requestError) { setError(requestError.message || 'Could not start WhatsApp.') } finally { setBusy(false) } }

  if (state === 'loading' && !health) return <p className="p-8 text-sm text-muted">Checking setup…</p>
  if (state === 'error' && !health) return <ErrorState title="Setup checks unavailable" message={error} onRetry={refresh} />

  const checks = [
    { label: 'Owner account', ok: true, detail: 'You are signed in with an owner account.' },
    { label: 'MongoDB', ok: health?.database === 'ready', detail: health?.database || 'unknown' },
    { label: 'Ollama model', ok: health?.ollama === 'ready', detail: health?.ollama === 'ready' ? health.ollamaModel : `${health?.ollama || 'unknown'} · ${health?.ollamaModel || ''}` },
    { label: 'Speech recognition', ok: health?.stt === 'ready', detail: health?.sttActiveModel || health?.sttModel || health?.stt || 'unknown' },
    { label: 'WhatsApp', ok: whatsapp?.state === 'CONNECTED', detail: whatsapp?.state || 'DISCONNECTED' },
  ]
  const ollamaModel = health?.ollamaModel

  return <div className="grid gap-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">First run</p><h1 className="mt-2 text-2xl font-extrabold">Setup wizard</h1><p className="mt-1 text-sm text-muted">Check the local services before recording your first khata entry.</p></div><Button variant="outline" disabled={state === 'loading'} onClick={refresh}><RefreshCw size={14} /> Refresh checks</Button></div>
    {error && <p className="rounded-md bg-dena-soft p-3 text-sm text-dena" role="alert">{error}</p>}
    <Card><CardHeader><CardTitle>Readiness checklist</CardTitle><p className="text-xs text-muted">Only an owner can see and change these setup controls.</p></CardHeader><CardContent className="grid gap-3">{checks.map(({ label, ok, detail }) => <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-3" key={label}><div className="flex items-center gap-3">{ok ? <Check className="text-lena" size={18} /> : <Circle className="text-pending" size={18} />}<div><p className="text-sm font-semibold">{label}</p><p className="text-xs text-muted">{detail}</p></div></div><Badge variant={ok ? 'success' : 'warning'}>{ok ? 'Ready' : 'Action needed'}</Badge></div>)}</CardContent></Card>
    <div className="grid gap-5 lg:grid-cols-2"><Card><CardHeader><CardTitle>AI model setup</CardTitle><p className="text-xs text-muted">Models stay on your computer and are selected in owner settings.</p></CardHeader><CardContent className="grid gap-3"><p className="text-sm text-muted">If Ollama reports the selected model missing, open PowerShell in a separate terminal and run:</p><code className="overflow-x-auto rounded-md border border-line bg-surface-muted px-3 py-2 text-sm">{ollamaModel ? `ollama pull ${ollamaModel}` : 'Set an Ollama model in owner settings first.'}</code><Button asChild variant="outline" className="justify-self-start"><Link to="/settings"><Settings2 size={15} /> Choose AI models and language</Link></Button></CardContent></Card>
      <Card><CardHeader><CardTitle>WhatsApp pairing</CardTitle><p className="text-xs text-muted">Connect the owner’s WhatsApp Web session and scan its QR code.</p></CardHeader><CardContent className="grid gap-3"><p className="text-sm text-muted">Current state: <strong className="text-ink">{whatsapp?.state || 'unknown'}</strong></p><div className="flex flex-wrap gap-2"><Button disabled={busy || whatsapp?.state === 'CONNECTED'} onClick={startWhatsApp}><WandSparkles size={15} /> {busy ? 'Starting…' : 'Start pairing'}</Button><Button asChild variant="outline"><Link to="/connect">Open connection page <ExternalLink size={14} /></Link></Button></div></CardContent></Card></div>
    <p className="text-xs leading-5 text-muted">A “Ready” result checks service availability. First-time model download, FFmpeg installation, and WhatsApp QR scanning are completed on this computer.</p>
  </div>
}
