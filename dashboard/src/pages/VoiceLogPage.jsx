import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, AudioLines, FileAudio, RefreshCw, ScanSearch } from 'lucide-react'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { fetchVoiceAudio, fetchVoiceNotes, rerunVoiceNote } from '../services/dashboardData.js'
import WaveformAudio from '../components/voice/WaveformAudio.jsx'

const statusVariant = (status) => status === 'APPLIED' ? 'success' : status === 'FAILED' ? 'danger' : status === 'AWAITING_CONFIRMATION' ? 'warning' : 'muted'
const statuses = ['ALL', 'RECEIVED', 'TRANSCRIBED', 'PARSED', 'APPLIED', 'AWAITING_CONFIRMATION', 'FAILED']

export default function VoiceLogPage() {
  const [items, setItems] = useState([])
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')
  const [audio, setAudio] = useState({})
  const [audioLoading, setAudioLoading] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [transcripts, setTranscripts] = useState({})
  const [rerunResults, setRerunResults] = useState({})
  const [rerunBusy, setRerunBusy] = useState('')
  const audioUrls = useRef(new Set())
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current
    try {
      const data = await fetchVoiceNotes({ page, limit: 20, ...(filter !== 'ALL' ? { status: filter } : {}) })
      if (currentRequest !== requestId.current) return
      setItems(data.items || []); setTotalPages(data.totalPages || 1); setTotal(data.total || 0); setState('ready'); setError('')
    } catch (requestError) { if (currentRequest === requestId.current) { setError(requestError.message || 'Voice log could not be loaded.'); setState('error') } }
  }, [filter, page])

  // load changes state only after its paginated request completes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); return () => { requestId.current += 1 } }, [load])
  useEffect(() => () => audioUrls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  async function loadAudio(noteId) {
    if (audio[noteId]) return
    setAudioLoading(noteId)
    try { const url = await fetchVoiceAudio(noteId); if (url) { audioUrls.current.add(url); setAudio((current) => ({ ...current, [noteId]: url })) } }
    catch (requestError) { setError(requestError.message || 'Audio could not be loaded.') }
    finally { setAudioLoading('') }
  }

  async function rerun(note) {
    setRerunBusy(note._id); setError('')
    try { const result = await rerunVoiceNote(note._id, transcripts[note._id] ?? note.transcript); setRerunResults((current) => ({ ...current, [note._id]: result })) }
    catch (requestError) { setError(requestError.message || 'Analysis could not be re-run.') }
    finally { setRerunBusy('') }
  }

  function setStatus(event) { setFilter(event.target.value); setPage(1); setRerunResults({}) }

  return <div className="grid gap-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Every message traced</p><h1 className="mt-2 text-2xl font-extrabold">Voice log</h1><p className="mt-1 text-sm text-muted">Audio, transcripts, model decisions and processing confidence for this owner.</p></div><Button variant="outline" onClick={load} disabled={state === 'loading'}><RefreshCw size={14} /> Refresh</Button></div>
    {error && <p role="alert" className="rounded-md bg-dena-soft p-3 text-sm text-dena">{error}</p>}
    {state === 'error' ? <ErrorState message={error} onRetry={load} /> : <Card><CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row"><div><CardTitle>Message history</CardTitle><p className="mt-1 text-xs text-muted">Dry-run re-analysis never changes ledger entries.</p></div><label className="grid gap-1 text-xs font-semibold">Filter status<select value={filter} onChange={setStatus} className="h-9 min-w-48 rounded-md border border-line bg-surface px-2 text-xs">{statuses.map((status) => <option key={status} value={status}>{status === 'ALL' ? 'All statuses' : status.replaceAll('_', ' ')}</option>)}</select></label></CardHeader>
      <CardContent className="grid gap-3">{state === 'loading' ? <p className="text-sm text-muted">Loading messages…</p> : !items.length ? <EmptyState icon={AudioLines} title="No messages found" description={filter === 'ALL' ? 'Processed WhatsApp audio and text will appear here.' : 'Try another status filter.'} /> : items.map((note) => <article className="grid gap-3 rounded-xl border border-line p-4" key={note._id}><div className="flex flex-wrap items-center gap-2"><Badge variant={statusVariant(note.status)}>{note.status?.replaceAll('_', ' ')}</Badge><Badge variant="muted">{note.kind}</Badge><span className="text-[11px] text-muted">{new Date(note.createdAt).toLocaleString('en-IN')}</span><span className="ml-auto text-[11px] text-muted">{note.latencyMs?.total ?? ((note.latencyMs?.stt || 0) + (note.latencyMs?.llm || 0))} ms</span></div>
        <div className="grid gap-3 xl:grid-cols-[1fr_auto]"><div className="min-w-0"><p className="break-words text-sm font-semibold">{note.transcript || 'Transcript not available'}</p><p className="mt-1 break-words text-xs text-muted">Intent: {note.llmJson?.intent || '—'} · Customer: {note.llmJson?.name || '—'} · Parser amount: {note.parserAmountPaise == null ? '—' : `₹${(note.parserAmountPaise / 100).toLocaleString('en-IN')}`}</p><div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted"><span>STT {note.confidence?.stt == null ? '—' : `${Math.round(note.confidence.stt * 100)}%`}</span><span>LLM {note.confidence?.llm == null ? '—' : `${Math.round(note.confidence.llm * 100)}%`}</span><span>Checks {note.confidence?.checks == null ? '—' : `${Math.round(note.confidence.checks * 100)}%`}</span><span>Decision {note.confidence?.final == null ? '—' : `${Math.round(note.confidence.final * 100)}%`}</span></div>{note.error && <p className="mt-2 text-xs text-dena">{note.error}</p>}</div>
          {note.kind === 'VOICE' && note.audioPath && <Button className="self-start" size="sm" variant="outline" disabled={audioLoading === note._id} onClick={() => loadAudio(note._id)}><FileAudio size={14} /> {audioLoading === note._id ? 'Loading…' : audio[note._id] ? 'Audio loaded' : 'Load audio'}</Button>}
        </div>
        {audio[note._id] && <WaveformAudio src={audio[note._id]} noteId={note._id} />}
        <details className="rounded-lg border border-line"><summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-primary">View parsed JSON and dry-run corrected transcript</summary><div className="grid gap-3 border-t border-line p-3"><pre className="max-h-48 overflow-auto rounded-md bg-surface-muted p-3 text-[11px] text-ink">{JSON.stringify(note.llmJson || {}, null, 2)}</pre><label className="grid gap-1 text-xs font-semibold">Transcript for dry run<textarea className="min-h-20 rounded-md border border-line bg-surface p-2 text-sm font-normal" maxLength={2000} value={transcripts[note._id] ?? note.transcript ?? ''} onChange={(event) => setTranscripts((current) => ({ ...current, [note._id]: event.target.value }))} /></label><Button className="justify-self-start" size="sm" variant="outline" disabled={rerunBusy === note._id || !(transcripts[note._id] ?? note.transcript)?.trim()} onClick={() => rerun(note)}><ScanSearch size={14} /> {rerunBusy === note._id ? 'Analyzing…' : 'Re-run analysis'}</Button>{rerunResults[note._id] && <div className="grid gap-1 rounded-md border border-line bg-surface-muted p-3"><p className="text-xs font-bold">Dry-run result · {rerunResults[note._id].decision?.needsConfirm ? 'Confirmation needed' : 'Ready for review'}</p><p className="text-xs text-muted">Intent: {rerunResults[note._id].llmJson?.intent || '—'} · Amount: {rerunResults[note._id].parserAmountPaise == null ? '—' : `₹${(rerunResults[note._id].parserAmountPaise / 100).toLocaleString('en-IN')}`} · Confidence: {Math.round((rerunResults[note._id].decision?.final || 0) * 100)}%</p><pre className="overflow-auto text-[10px] text-muted">{JSON.stringify(rerunResults[note._id].decision || {}, null, 2)}</pre></div>}</div></details>
      </article>)}</CardContent>
      {state === 'ready' && total > 0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3"><p className="text-xs text-muted">Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}</p><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft size={13} /> Previous</Button><Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next <ArrowRight size={13} /></Button></div></div>}
    </Card>}
  </div>
}
