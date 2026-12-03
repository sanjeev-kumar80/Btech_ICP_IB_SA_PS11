import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock3, X } from 'lucide-react'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { cancelPending, confirmPending, fetchContacts, fetchPending } from '../services/dashboardData.js'
import { formatIndianPaise } from '../lib/utils.js'

const PAGE_SIZE = 20

export default function PendingPage() {
  const [items, setItems] = useState([])
  const [contacts, setContacts] = useState([])
  const [amounts, setAmounts] = useState({})
  const [contactIds, setContactIds] = useState({})
  const [names, setNames] = useState({})
  const [phones, setPhones] = useState({})
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current
    try {
      const [data, contactData] = await Promise.all([fetchPending({ page, limit: PAGE_SIZE }), fetchContacts()])
      if (currentRequest !== requestId.current) return
      setItems(data.items || []); setTotal(data.total || 0); setTotalPages(Math.max(1, data.totalPages || 1))
      setContacts(contactData.items || []); setState('ready'); setError('')
    } catch (requestError) { if (currentRequest === requestId.current) { setError(requestError.message || 'Pending actions could not be loaded.'); setState('error') } }
  }, [page])

  // load changes state only after its paginated requests complete.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); return () => { requestId.current += 1 } }, [load])

  async function resolve(item, action) {
    setBusyId(item._id); setError('')
    try {
      if (action === 'confirm') {
        const amountPaise = item.proposal?.missing === 'amount' ? Math.round(Number(amounts[item._id]) * 100) : undefined
        const contactId = contactIds[item._id]
        await confirmPending(item._id, {
          ...(Number.isSafeInteger(amountPaise) && amountPaise > 0 ? { amountPaise } : {}),
          ...(contactId ? { contactId } : {}), ...(names[item._id]?.trim() ? { name: names[item._id].trim() } : {}),
          ...(phones[item._id]?.trim() ? { phone: phones[item._id].trim() } : {}),
        })
      } else await cancelPending(item._id)
      if (items.length === 1 && page > 1) setPage((current) => current - 1)
      else await load()
    } catch (requestError) { setError(requestError.message || 'Action could not be saved.') }
    finally { setBusyId('') }
  }

  return <div className="grid gap-6">
    <div><p className="text-xs font-bold uppercase tracking-widest text-pending">Owner review</p><h1 className="mt-2 text-2xl font-extrabold">Pending actions</h1><p className="mt-1 text-sm text-muted">Confirm or cancel proposed changes before they affect the ledger.</p></div>
    {error && <p role="alert" className="rounded-md bg-dena-soft p-3 text-sm text-dena">{error}</p>}
    {state === 'error' ? <ErrorState onRetry={load} /> : <Card>
      <CardHeader><CardTitle>Awaiting your decision</CardTitle><p className="text-xs text-muted">{total} open {total === 1 ? 'action' : 'actions'}</p></CardHeader>
      <CardContent className="grid gap-3">
        {state === 'loading' ? <p className="text-sm text-muted">Loading actions…</p> : !items.length ? <EmptyState icon={Clock3} title="Nothing needs your review" description="Low-confidence or high-value messages will appear here." /> : items.map((item) => {
          const needsContact = item.options?.length > 0 || item.proposal?.missing === 'contact'
          const options = item.options?.length ? item.options : contacts.map((contact) => ({ contactId: contact._id, name: contact.name }))
          const amountReady = item.proposal?.missing !== 'amount' || Number(amounts[item._id]) > 0
          const contactReady = !needsContact || Boolean(contactIds[item._id])
          const nameReady = item.proposal?.missing !== 'name' || Boolean(names[item._id]?.trim())
          const phoneReady = item.proposal?.missing !== 'phone' || Boolean(phones[item._id]?.trim())
          return <article className="rounded-lg border border-line p-4" key={item._id}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1">
              <Badge variant="warning">Pending confirmation</Badge><p className="mt-3 font-bold">{item.prompt || item.proposal?.intent?.replaceAll('_', ' ') || 'Ledger action'}</p>
              <p className="mt-1 text-xs text-muted">{item.proposal?.name || 'Contact not selected'}{item.proposal?.amountPaise ? ` · ${formatIndianPaise(item.proposal.amountPaise)}` : ''}</p>
              {needsContact && <label className="mt-3 grid max-w-xs gap-1 text-xs font-semibold">Choose contact<select className="rounded-md border border-line bg-surface px-3 py-2 text-sm" value={contactIds[item._id] || ''} onChange={(event) => setContactIds((current) => ({ ...current, [item._id]: event.target.value }))}><option value="">Select a contact</option>{options.map((option) => <option key={option.contactId} value={option.contactId}>{option.name}</option>)}</select></label>}
              {item.proposal?.missing === 'name' && <label className="mt-3 grid max-w-xs gap-1 text-xs font-semibold">Contact name<input required maxLength={80} className="rounded-md border border-line bg-surface px-3 py-2 text-sm" value={names[item._id] || ''} onChange={(event) => setNames((current) => ({ ...current, [item._id]: event.target.value }))} /></label>}
              {item.proposal?.missing === 'phone' && <label className="mt-3 grid max-w-xs gap-1 text-xs font-semibold">Phone number<input required maxLength={40} className="rounded-md border border-line bg-surface px-3 py-2 text-sm" value={phones[item._id] || ''} onChange={(event) => setPhones((current) => ({ ...current, [item._id]: event.target.value }))} /></label>}
              {item.proposal?.missing === 'amount' && <label className="mt-3 grid max-w-xs gap-1 text-xs font-semibold">Amount (₹)<input type="number" min="0.01" step="0.01" className="rounded-md border border-line bg-surface px-3 py-2 text-sm" value={amounts[item._id] || ''} onChange={(event) => setAmounts((current) => ({ ...current, [item._id]: event.target.value }))} placeholder="0.00" /></label>}
              <p className="mt-2 text-[11px] text-muted">Expires {new Date(item.expiresAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</p>
            </div><div className="flex gap-2"><Button size="sm" disabled={busyId === item._id || !amountReady || !contactReady || !nameReady || !phoneReady} onClick={() => resolve(item, 'confirm')}><Check size={14} /> Confirm</Button><Button size="sm" variant="outline" disabled={busyId === item._id} onClick={() => resolve(item, 'cancel')}><X size={14} /> Cancel</Button></div></div>
          </article>
        })}
      </CardContent>
      {state === 'ready' && total > 0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3"><p className="text-xs text-muted">Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}</p><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft size={13} /> Previous</Button><Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next <ArrowRight size={13} /></Button></div></div>}
    </Card>}
  </div>
}
