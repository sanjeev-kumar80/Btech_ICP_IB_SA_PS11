import { useEffect, useState } from 'react'
import { ArrowLeft, RotateCcw, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { BalanceChip } from '../components/ui/balance-chip.jsx'
import { createEntry, fetchContactEntries, fetchContacts, undoEntry } from '../services/dashboardData.js'
import { formatIndianPaise } from '../lib/utils.js'

function ContactLedgerPage() {
  const { id } = useParams()
  const [contact, setContact] = useState(null)
  const [ledger, setLedger] = useState({ items: [], balancePaise: 0 })
  const [state, setState] = useState('loading')
  const [form, setForm] = useState({ type: 'ADD_CREDIT', amount: '', note: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([fetchContacts(), fetchContactEntries(id)]).then(([contacts, entries]) => {
      if (!active) return
      setContact(contacts.items.find((item) => item._id === id) || null)
      setLedger(entries)
      setState('ready')
    }).catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [id, refresh])

  async function submitEntry(event) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      await createEntry(id, { ...form, amountRupees: Number(form.amount) })
      setForm({ ...form, amount: '', note: '' }); setRefresh((value) => value + 1)
    } catch (requestError) { setError(requestError.message || 'Entry could not be saved.') }
    finally { setBusy(false) }
  }

  async function reverse(entryId) {
    if (!window.confirm('Add a reversing entry for this transaction?')) return
    setBusy(true); setError('')
    try { await undoEntry(entryId); setRefresh((value) => value + 1) }
    catch (requestError) { setError(requestError.message || 'Entry could not be reversed.') }
    finally { setBusy(false) }
  }

  if (state === 'loading') return <div className="p-8 text-sm text-muted">Loading khata…</div>
  if (state === 'error') return <ErrorState title="Khata could not be loaded" onRetry={() => setRefresh((value) => value + 1)} />
  if (!contact) return <ErrorState title="Contact not found" message="This contact may have been removed or belongs to another account." />

  return <div className="grid gap-6">
    <div><Link className="inline-flex items-center gap-2 text-xs font-bold text-primary" to="/contacts"><ArrowLeft size={15} /> All contacts</Link><div className="mt-4 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-lena">Contact khata</p><h1 className="mt-1 text-2xl font-extrabold">{contact.name}</h1><p className="mt-1 text-sm text-muted">{contact.phone || 'Phone number not added'}</p></div><BalanceChip direction={ledger.balancePaise >= 0 ? 'lena' : 'dena'} paise={Math.abs(ledger.balancePaise)} /></div></div>
    {error && <p role="alert" className="rounded-md bg-[#fcebea] p-3 text-sm text-dena">{error}</p>}
    <Card><CardHeader><CardTitle>Add a manual entry</CardTitle></CardHeader><CardContent><form className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto]" onSubmit={submitEntry}>
      <label className="grid gap-1 text-xs font-semibold">Transaction<select className="h-10 rounded-md border border-line bg-white px-2 text-sm" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="ADD_CREDIT">Udhaar diya · Lena</option><option value="PAYMENT_RECEIVED">Payment mila</option><option value="ADD_DEBIT">Maal liya · Dena</option><option value="PAYMENT_MADE">Payment kiya</option></select></label>
      <label className="grid gap-1 text-xs font-semibold">Amount (₹)<input required min="0.01" step="0.01" type="number" className="h-10 rounded-md border border-line bg-white px-3 text-sm" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
      <label className="grid gap-1 text-xs font-semibold">Note<input maxLength={500} className="h-10 rounded-md border border-line bg-white px-3 text-sm" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Optional note" /></label>
      <Button className="self-end" disabled={busy}><Plus size={15} /> Add entry</Button>
    </form></CardContent></Card>
    <Card><CardHeader><CardTitle>Transactions</CardTitle><p className="text-xs text-muted">Each correction adds a reversal; original records stay in the khata.</p></CardHeader><CardContent className="grid gap-3">
      {!ledger.items.length ? <EmptyState title="No entries yet" description="Add a transaction above or send a WhatsApp voice note." /> : ledger.items.map((entry) => <article className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4" key={entry._id}><div><p className="font-bold">{entry.type.replaceAll('_', ' ')}</p><p className="mt-1 text-xs text-muted">{entry.note || 'No note'} · {entry.source || 'manual'} · {new Date(entry.date || entry.createdAt).toLocaleString('en-IN')}</p>{entry.type === 'REVERSAL' && <p className="mt-1 text-[11px] text-pending">Reversal of {String(entry.reversesEntryId)}</p>}</div><div className="flex items-center gap-3"><span className={`font-bold tabular-nums ${entry.direction === 1 ? 'text-lena' : 'text-dena'}`}>{entry.direction === 1 ? '+' : '−'}{formatIndianPaise(entry.amountPaise)}</span>{entry.type !== 'REVERSAL' && !entry.reversed && <Button size="sm" variant="outline" disabled={busy} onClick={() => reverse(entry._id)}><RotateCcw size={13} /> Undo</Button>}</div></article>)}
    </CardContent></Card>
  </div>
}

export default ContactLedgerPage
