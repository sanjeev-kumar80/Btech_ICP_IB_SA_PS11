import { useEffect, useState } from 'react'
import { Save, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { fetchHealth, fetchSettings, updateSettings } from '../services/dashboardData.js'

const defaults = { confThreshold: 0.75, bigAmountPaise: 500000, bigAmountRupees: 5000, replyLanguage: 'hinglish', replyStyle: 'concise', ollamaModel: '', whisperModel: '', whisperLanguage: 'auto' }

export default function SettingsPage() {
  const [settings, setSettings] = useState(defaults)
  const [health, setHealth] = useState(null)
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const profile = await fetchSettings()
      const checks = await fetchHealth(profile.ollamaModel)
      setSettings({ ...defaults, ...profile, bigAmountRupees: Math.round((profile.bigAmountPaise ?? defaults.bigAmountPaise) / 100) })
      setHealth(checks); setState('ready'); setError('')
    } catch (requestError) { setError(requestError.message); setState('error') }
  }
  // load changes state only after the settings and health requests complete.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [])

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setSaved(false)
    try {
      const result = await updateSettings({
        confThreshold: Number(settings.confThreshold),
        bigAmountPaise: Math.round(Number(settings.bigAmountRupees) * 100),
        replyLanguage: settings.replyLanguage,
        replyStyle: settings.replyStyle,
        ollamaModel: settings.ollamaModel.trim(),
        whisperModel: settings.whisperModel.trim(),
        whisperLanguage: settings.whisperLanguage,
      })
      setSettings({ ...defaults, ...result, bigAmountRupees: Math.round((result.bigAmountPaise ?? defaults.bigAmountPaise) / 100) }); setSaved(true)
    } catch (requestError) { setError(requestError.message || 'Settings could not be saved.') }
    finally { setBusy(false) }
  }

  if (state === 'loading') return <p className="p-8 text-sm text-muted">Loading owner settings…</p>
  if (state === 'error') return <ErrorState title="Settings unavailable" message={error} onRetry={load} />

  return <div className="grid gap-6">
    <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Owner preferences</p><h1 className="mt-2 text-2xl font-extrabold">Settings</h1><p className="mt-1 text-sm text-muted">Set how Munim understands messages and when it asks you to approve a change.</p></div>
    {error && <p role="alert" className="rounded-md bg-dena-soft p-3 text-sm text-dena">{error}</p>}
    <form className="grid gap-5" onSubmit={submit}>
      <Card><CardHeader className="flex-row items-center gap-3"><SlidersHorizontal className="text-primary" size={19} /><div><CardTitle>Safety and replies</CardTitle><p className="mt-1 text-xs text-muted">Low-confidence, large-value and uncertain changes require your approval.</p></div></CardHeader><CardContent className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold">Minimum confidence to auto-apply <span className="text-xs font-normal text-muted">Set between 0 and 1. Default is 0.75.</span><input className="h-10 rounded-md border border-line bg-surface px-3" type="number" min="0" max="1" step="0.01" required value={settings.confThreshold} onChange={(event) => setSettings({ ...settings, confThreshold: event.target.value })} /></label>
        <label className="grid gap-2 text-sm font-semibold">Large transaction threshold (₹)<span className="text-xs font-normal text-muted">Transactions at or above this amount always need approval.</span><input className="h-10 rounded-md border border-line bg-surface px-3" type="number" min="1" step="1" required value={settings.bigAmountRupees} onChange={(event) => setSettings({ ...settings, bigAmountRupees: event.target.value })} /></label>
        <label className="grid gap-2 text-sm font-semibold">Reply language<select className="h-10 rounded-md border border-line bg-surface px-3" value={settings.replyLanguage} onChange={(event) => setSettings({ ...settings, replyLanguage: event.target.value })}><option value="hinglish">Hinglish</option><option value="hindi">Hindi</option><option value="english">English</option></select></label>
        <label className="grid gap-2 text-sm font-semibold">Reply style<select className="h-10 rounded-md border border-line bg-surface px-3" value={settings.replyStyle} onChange={(event) => setSettings({ ...settings, replyStyle: event.target.value })}><option value="concise">Concise</option><option value="friendly">Friendly</option></select></label>
      </CardContent></Card>
      <Card><CardHeader className="flex-row items-center gap-3"><Sparkles className="text-primary" size={19} /><div><CardTitle>Local AI models</CardTitle><p className="mt-1 text-xs text-muted">Overrides apply only to this owner; leave a model blank to use the server default.</p></div></CardHeader><CardContent className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold">Ollama model <span className="text-xs font-normal text-muted">Installed models: {health?.ollamaModels?.length ? health.ollamaModels.join(', ') : `server default (${health?.ollamaModel || 'not reported'})`}</span><input list="ollama-model-list" className="h-10 rounded-md border border-line bg-surface px-3 font-normal" maxLength={100} value={settings.ollamaModel} onChange={(event) => setSettings({ ...settings, ollamaModel: event.target.value })} placeholder={health?.ollamaModel || 'Use server default'} /><datalist id="ollama-model-list">{(health?.ollamaModels || []).map((model) => <option key={model} value={model} />)}</datalist></label>
        <label className="grid gap-2 text-sm font-semibold">Whisper model <span className="text-xs font-normal text-muted">Installed model is loaded locally when first used.</span><input className="h-10 rounded-md border border-line bg-surface px-3 font-normal" maxLength={100} value={settings.whisperModel} onChange={(event) => setSettings({ ...settings, whisperModel: event.target.value })} placeholder={health?.sttModel || 'Use server default'} /></label>
        <label className="grid gap-2 text-sm font-semibold">Speech language<select className="h-10 rounded-md border border-line bg-surface px-3" value={settings.whisperLanguage} onChange={(event) => setSettings({ ...settings, whisperLanguage: event.target.value })}><option value="auto">Auto detect</option><option value="hi">Hindi / Hinglish</option><option value="en">English</option></select></label>
        <p className="self-end text-xs leading-5 text-muted">No cloud API key is needed. Start Ollama and the local faster-whisper service from your computer before sending voice notes.</p>
      </CardContent></Card>
      <div className="flex items-center gap-3"><Button disabled={busy}>{busy ? 'Saving…' : <><Save size={15} /> Save settings</>}</Button>{saved && <span className="text-sm font-semibold text-lena" role="status">Saved to your owner account.</span>}</div>
    </form>
  </div>
}
