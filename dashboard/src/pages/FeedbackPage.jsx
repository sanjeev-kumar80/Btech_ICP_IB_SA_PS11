import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Inbox, MessageSquareText, RefreshCw } from 'lucide-react'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { fetchFeedback, updateFeedbackStatus } from '../services/dashboardData.js'

const PAGE_SIZE = 20
const statuses = ['ALL', 'NEW', 'READ', 'RESOLVED']

export default function FeedbackPage() {
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [filter, setFilter] = useState('ALL')
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current
    try {
      const result = await fetchFeedback({ page, limit: PAGE_SIZE, ...(filter !== 'ALL' ? { status: filter } : {}) })
      if (currentRequest !== requestId.current) return
      setItems(result.items || []); setTotal(result.total || 0); setTotalPages(Math.max(1, result.totalPages || 1)); setState('ready'); setError('')
    } catch (requestError) { if (currentRequest === requestId.current) { setError(requestError.message || 'Feedback inbox could not be loaded.'); setState('error') } }
  }, [page, filter])
  // load changes state only after its inbox request completes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); return () => { requestId.current += 1 } }, [load])

  async function changeStatus(item, status) {
    setBusyId(item._id); setError('')
    try { await updateFeedbackStatus(item._id, status); await load() }
    catch (requestError) { setError(requestError.message || 'Feedback status could not be updated.') }
    finally { setBusyId('') }
  }

  return <div className="grid gap-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Customer voice</p><h1 className="mt-2 text-2xl font-extrabold">Feedback inbox</h1><p className="mt-1 text-sm text-muted">Read suggestions, questions and issue reports sent from the public page.</p></div><Button variant="outline" disabled={state === 'loading'} onClick={load}><RefreshCw size={14} /> Refresh</Button></div>
    {error && <p role="alert" className="rounded-md bg-dena-soft p-3 text-sm text-dena">{error}</p>}
    {state === 'error' ? <ErrorState onRetry={load} /> : <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3"><div><CardTitle>Messages</CardTitle><p className="mt-1 text-xs text-muted">{total} {filter === 'ALL' ? 'total messages' : `${filter.toLowerCase()} messages`}</p></div><label className="grid gap-1 text-xs font-semibold">Filter<select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1) }} className="h-9 min-w-36 rounded-md border border-line bg-surface px-2 text-xs">{statuses.map((status) => <option key={status} value={status}>{status === 'ALL' ? 'All statuses' : status}</option>)}</select></label></CardHeader>
      <CardContent className="grid gap-3">{state === 'loading' ? <p className="text-sm text-muted">Loading feedback…</p> : !items.length ? <EmptyState icon={Inbox} title="Inbox is clear" description="Messages from the landing page will appear here." /> : items.map((item) => <article key={item._id} className="grid gap-3 rounded-xl border border-line p-4"><div className="flex flex-wrap items-center gap-2"><Badge variant={item.status === 'NEW' ? 'warning' : item.status === 'RESOLVED' ? 'success' : 'muted'}>{item.status}</Badge><Badge variant="muted">{item.category}</Badge><time className="ml-auto text-[11px] text-muted" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('en-IN')}</time></div><div><h2 className="font-bold">{item.name} <a className="text-xs font-normal text-primary hover:underline" href={`mailto:${encodeURIComponent(item.email)}`}>{item.email}</a></h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink">{item.message}</p></div><div className="flex flex-wrap gap-2">{item.status !== 'READ' && <Button size="sm" variant="outline" disabled={busyId === item._id} onClick={() => changeStatus(item, 'READ')}><MessageSquareText size={14} /> Mark read</Button>}{item.status !== 'RESOLVED' && <Button size="sm" disabled={busyId === item._id} onClick={() => changeStatus(item, 'RESOLVED')}>Mark resolved</Button>}{item.status === 'RESOLVED' && <Button size="sm" variant="outline" disabled={busyId === item._id} onClick={() => changeStatus(item, 'NEW')}>Reopen</Button>}</div></article>)}</CardContent>
      {state === 'ready' && total > 0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3"><p className="text-xs text-muted">Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}</p><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft size={13} /> Previous</Button><Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next <ArrowRight size={13} /></Button></div></div>}
    </Card>}
  </div>
}
