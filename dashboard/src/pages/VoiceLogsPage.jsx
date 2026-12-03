import { AudioLines, Search } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { fetchVoiceNotes } from '../services/dashboardData.js'
import { Badge } from '../components/ui/badge.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { DataTable } from '../components/ui/data-table.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'

function ConfidenceBar({ value }) {
  const percent = Math.round((value || 0) * 100)
  return <div className="min-w-[110px]"><div className="flex justify-between text-[10px] text-muted"><span>Confidence</span><b>{percent}%</b></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#ece8de]"><div className={`h-full rounded-full ${percent >= 75 ? 'bg-lena' : percent >= 50 ? 'bg-pending' : 'bg-dena'}`} style={{ width: `${percent}%` }} /></div></div>
}

function VoiceLogsPage() {
  const [notes, setNotes] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState(null)
  const [state, setState] = useState('loading')

  const load = useCallback(async () => {
    setState('loading')
    try {
      const data = await fetchVoiceNotes({ status: status || undefined })
      setNotes(data.items)
      setState('ready')
    } catch {
      setState('error')
    }
  }, [status])

  useEffect(() => {
    const timeout = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timeout)
  }, [load])

  const filtered = notes.filter((note) => `${note.transcript || ''} ${note.status || ''}`.toLowerCase().includes(search.toLowerCase()))
  const columns = [
    { key: 'transcript', header: 'Voice / text', cell: (note) => <button type="button" onClick={() => setSelected(note)} className="flex max-w-[420px] items-center gap-2 text-left"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#edf1fa] text-primary"><AudioLines size={15} /></span><span><b className="block truncate text-sm text-ink">{note.transcript || 'No transcript'}</b><small className="block text-[10px] text-muted">{note.kind}</small></span></button> },
    { key: 'confidence', header: 'Confidence', cell: (note) => <ConfidenceBar value={note.confidence ?? note.sttConfidence} /> },
    { key: 'status', header: 'Status', cell: (note) => <Badge variant={note.status === 'APPLIED' ? 'lena' : note.status === 'AWAITING_CONFIRMATION' ? 'pending' : note.status === 'FAILED' ? 'dena' : 'muted'}>{String(note.status).replaceAll('_', ' ').toLowerCase()}</Badge> },
    { key: 'date', header: 'Received', cell: (note) => <span className="whitespace-nowrap text-xs text-muted">{new Date(note.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> },
  ]

  return (
    <div className="grid min-w-0 gap-6">
      <div><p className="text-xs font-bold uppercase tracking-widest text-lena">AI audit trail</p><h1 className="mt-2 text-2xl font-extrabold text-ink">Voice Logs</h1><p className="mt-1 text-sm text-muted">Review transcripts, decisions, latency and confidence.</p></div>
      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle>Incoming notes</CardTitle><p className="mt-1 text-xs text-muted">Search transcript or status.</p></div><div className="flex min-w-0 flex-col gap-2 sm:flex-row"><label className="flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3"><Search size={15} className="shrink-0 text-muted" /><input className="min-w-0 w-full bg-transparent text-sm outline-none sm:w-52" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search logs" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-md border border-line bg-white px-3 text-xs"><option value="">All statuses</option><option value="APPLIED">Applied</option><option value="AWAITING_CONFIRMATION">Awaiting</option><option value="FAILED">Failed</option><option value="CANCELLED">Cancelled</option></select></div></CardHeader>
        <CardContent className="px-0 pb-0">
          {state === 'loading' ? <div className="grid gap-3 px-5 pb-5">{[1,2,3,4].map((item) => <Skeleton className="h-12" key={item} />)}</div> : state === 'error' ? <ErrorState title="Voice logs unavailable" onRetry={load} /> : <DataTable columns={columns} data={filtered} emptyState={<EmptyState icon={AudioLines} title={search || status ? 'No matching voice logs' : 'No voice logs yet'} description="Voice and text messages will appear here after receipt." />} />}
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="left-auto right-0 top-0 h-full max-h-screen w-[calc(100%-16px)] max-w-md translate-x-0 translate-y-0 overflow-y-auto rounded-none sm:w-[430px]">
          {selected && <><DialogHeader><DialogTitle>Voice note detail</DialogTitle><DialogDescription>{new Date(selected.createdAt).toLocaleString('en-IN')}</DialogDescription></DialogHeader>
            <div className="grid gap-5"><ConfidenceBar value={selected.confidence ?? selected.sttConfidence} /><section><p className="text-xs font-bold uppercase text-muted">Transcript</p><p className="mt-2 rounded-md border border-line bg-[#fffdf8] p-3 text-sm leading-6 text-ink">{selected.transcript || 'No transcript'}</p></section><section><p className="text-xs font-bold uppercase text-muted">Status</p><div className="mt-2"><Badge variant={selected.status === 'APPLIED' ? 'lena' : 'pending'}>{selected.status}</Badge></div></section><section><p className="text-xs font-bold uppercase text-muted">Latency</p><div className="mt-2 grid grid-cols-2 gap-2"><div className="rounded-md border border-line p-3"><p className="text-[10px] text-muted">STT</p><p className="mt-1 font-bold">{selected.latencyMs?.stt ?? 0} ms</p></div><div className="rounded-md border border-line p-3"><p className="text-[10px] text-muted">LLM</p><p class="mt-1 font-bold">{selected.latencyMs?.llm ?? 0} ms</p></div></div></section><details className="rounded-md border border-line p-3"><summary className="cursor-pointer text-sm font-bold text-ink">LLM JSON</summary><pre className="mt-3 max-w-full overflow-x-auto rounded-md bg-ink p-3 text-[11px] leading-5 text-white">{JSON.stringify(selected.llmJson || {}, null, 2)}</pre></details></div></>}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default VoiceLogsPage
