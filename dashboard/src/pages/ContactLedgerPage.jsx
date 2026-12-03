import { useEffect, useState } from 'react'
import { ArrowLeft, BellRing, Combine, Pencil, RotateCcw, Plus, Save } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { BalanceChip } from '../components/ui/balance-chip.jsx'
import { createEntry, fetchContact, fetchContactEntries, fetchContacts, mergeContacts, updateContact, undoEntry } from '../services/dashboardData.js'
import { formatIndianPaise } from '../lib/utils.js'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog.jsx'
import { previewReminder, sendReminder } from '../services/dashboardData.js'

function ContactLedgerPage() {
  const { id } = useParams()
  const [contact, setContact] = useState(null)
  const [ledger, setLedger] = useState({ items: [], balancePaise: 0 })
  const [state, setState] = useState('loading')
  const [form, setForm] = useState({ type: 'ADD_CREDIT', amount: '', note: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ name: '', phone: '', aliases: '' })
  const [mergeOpen, setMergeOpen] = useState(false)
  const [mergeSearch, setMergeSearch] = useState('')
  const [mergeCandidates, setMergeCandidates] = useState([])
  const [duplicateId, setDuplicateId] = useState('')
  const [reminderOpen, setReminderOpen] = useState(false)
  const [reminderPreview, setReminderPreview] = useState(null)
  const [reminderBusy, setReminderBusy] = useState(false)
  const [reminderError, setReminderError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([fetchContact(id), fetchContactEntries(id, { page: 1, limit: 20 })]).then(([contactData, entries]) => {
      if (!active) return
      setContact(contactData)
      setLedger(entries)
      setPage(1)
      setEditForm({ name: contactData.name || '', phone: contactData.phone || '', aliases: (contactData.aliases || []).join(', ') })
      setError('')
      setState('ready')
    }).catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [id, refresh])

  useEffect(() => {
    if (!mergeOpen) return
    let active = true
    fetchContacts(mergeSearch, { page: 1, limit: 100 }).then((data) => {
      if (active) setMergeCandidates((data.items || []).filter((item) => item._id !== id))
    }).catch((requestError) => { if (active) setError(requestError.message || 'Contacts could not be loaded.') })
    return () => { active = false }
  }, [id, mergeOpen, mergeSearch])

  async function submitEntry(event) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      await createEntry(id, { ...form, amountRupees: Number(form.amount) })
      setForm({ ...form, amount: '', note: '' }); setPage(1); setRefresh((value) => value + 1)
    } catch (requestError) { setError(requestError.message || 'Entry could not be saved.') }
    finally { setBusy(false) }
  }

  async function loadMore() {
    setLoadingMore(true)
    try { const next = await fetchContactEntries(id, { page: page + 1, limit: 20 }); setLedger((current) => ({ ...next, items: [...current.items, ...next.items] })); setPage((value) => value + 1) }
    catch (requestError) { setError(requestError.message || 'More transactions could not be loaded.') }
    finally { setLoadingMore(false) }
  }

  async function saveContact(event) {
    event.preventDefault(); setBusy(true); setModalError('')
    try {
      const updated = await updateContact(id, { name: editForm.name.trim(), phone: editForm.phone.trim(), aliases: editForm.aliases.split(',').map((alias) => alias.trim()).filter(Boolean) })
      setContact(updated); setEditOpen(false)
    } catch (requestError) { setModalError(requestError.message || 'Contact details could not be saved.') }
    finally { setBusy(false) }
  }

  async function mergeDuplicate(event) {
    event.preventDefault()
    const duplicate = mergeCandidates.find((item) => item._id === duplicateId)
    if (!duplicate || !window.confirm(`Merge ${duplicate.name} into ${contact.name}? Entries stay in the ledger, but the contacts cannot be unmerged here.`)) return
    setBusy(true); setModalError('')
    try { const result = await mergeContacts(id, duplicateId); setContact(result.contact); setMergeOpen(false); setDuplicateId(''); setRefresh((value) => value + 1) }
    catch (requestError) { setModalError(requestError.message || 'Contacts could not be merged.') }
    finally { setBusy(false) }
  }

  async function openReminder() {
    setReminderOpen(true); setReminderPreview(null); setReminderError(''); setReminderBusy(true)
    try { setReminderPreview(await previewReminder(id)) }
    catch (requestError) { setReminderError(requestError.message || 'Reminder preview is unavailable.') }
    finally { setReminderBusy(false) }
  }

  async function confirmReminder() {
    if (!window.confirm(`Send this payment reminder to ${contact.name} on WhatsApp now?`)) return
    setReminderBusy(true); setReminderError('')
    try { await sendReminder(id); setReminderPreview((current) => current ? { ...current, canSend: false, lastReminderAt: new Date().toISOString(), nextAvailableAt: new Date(Date.now() + 86400000).toISOString(), sent: true } : current) }
    catch (requestError) { setReminderError(requestError.message || 'Reminder could not be sent.') }
    finally { setReminderBusy(false) }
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
    <div><Link className="inline-flex items-center gap-2 text-xs font-bold text-primary" to="/contacts"><ArrowLeft size={15} /> All contacts</Link><div className="mt-4 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-lena">Contact khata</p><h1 className="mt-1 text-2xl font-extrabold">{contact.name}</h1><p className="mt-1 text-sm text-muted">{contact.phone || 'Phone number not added'}{contact.aliases?.length ? ` · Also known as ${contact.aliases.join(', ')}` : ''}</p></div><div className="flex flex-wrap items-center gap-2"><BalanceChip direction={ledger.balancePaise >= 0 ? 'lena' : 'dena'} paise={Math.abs(ledger.balancePaise)} /><Button variant="outline" disabled={ledger.balancePaise <= 0} onClick={openReminder}><BellRing size={14} /> Remind customer</Button><Button variant="outline" onClick={() => { setModalError(''); setEditOpen(true) }}><Pencil size={14} /> Edit</Button><Button variant="outline" onClick={() => { setModalError(''); setMergeOpen(true) }}><Combine size={14} /> Merge duplicate</Button></div></div></div>
    {error && <p role="alert" className="rounded-md bg-[#fcebea] p-3 text-sm text-dena">{error}</p>}
    <Card><CardHeader><CardTitle>Add a manual entry</CardTitle></CardHeader><CardContent><form className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto]" onSubmit={submitEntry}>
      <label className="grid gap-1 text-xs font-semibold">Transaction<select className="h-10 rounded-md border border-line bg-surface px-2 text-sm" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="ADD_CREDIT">Udhaar diya · Lena</option><option value="PAYMENT_RECEIVED">Payment mila</option><option value="ADD_DEBIT">Maal liya · Dena</option><option value="PAYMENT_MADE">Payment kiya</option></select></label>
      <label className="grid gap-1 text-xs font-semibold">Amount (₹)<input required min="0.01" step="0.01" type="number" className="h-10 rounded-md border border-line bg-surface px-3 text-sm" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
      <label className="grid gap-1 text-xs font-semibold">Note<input maxLength={500} className="h-10 rounded-md border border-line bg-surface px-3 text-sm" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Optional note" /></label>
      <Button className="self-end" disabled={busy}><Plus size={15} /> Add entry</Button>
    </form></CardContent></Card>
    <Card><CardHeader><CardTitle>Transactions</CardTitle><p className="text-xs text-muted">Each correction adds a reversal; original records stay in the khata.</p></CardHeader><CardContent className="grid gap-3">
      {!ledger.items.length ? <EmptyState title="No entries yet" description="Add a transaction above or send a WhatsApp voice note." /> : ledger.items.map((entry) => <article className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4" key={entry._id}><div><p className="font-bold">{entry.type.replaceAll('_', ' ')}</p><p className="mt-1 text-xs text-muted">{entry.note || 'No note'} · {entry.source || 'manual'} · {new Date(entry.date || entry.createdAt).toLocaleString('en-IN')}</p>{entry.type === 'REVERSAL' && <p className="mt-1 text-[11px] text-pending">Reversal of {String(entry.reversesEntryId)}</p>}</div><div className="flex items-center gap-3"><span className={`font-bold tabular-nums ${entry.direction === 1 ? 'text-lena' : 'text-dena'}`}>{entry.direction === 1 ? '+' : '−'}{formatIndianPaise(entry.amountPaise)}</span>{entry.type !== 'REVERSAL' && !entry.reversed && <Button size="sm" variant="outline" disabled={busy} onClick={() => reverse(entry._id)}><RotateCcw size={13} /> Undo</Button>}</div></article>)}
      {ledger.page < ledger.totalPages && <Button variant="outline" className="justify-self-center" disabled={loadingMore} onClick={loadMore}>{loadingMore ? 'Loading…' : 'Load more transactions'}</Button>}
    </CardContent></Card>
    <Dialog open={editOpen} onOpenChange={(open) => { setModalError(''); setEditOpen(open) }}><DialogContent><DialogHeader><DialogTitle>Edit contact</DialogTitle><DialogDescription>Update this customer’s name, phone or aliases. Ledger entries remain unchanged.</DialogDescription></DialogHeader><form className="grid gap-4" onSubmit={saveContact}><label className="grid gap-1.5 text-sm font-semibold">Name<input className="h-10 rounded-md border border-line bg-surface px-3 font-normal" required maxLength={80} value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} /></label><label className="grid gap-1.5 text-sm font-semibold">Phone<input className="h-10 rounded-md border border-line bg-surface px-3 font-normal" maxLength={40} value={editForm.phone} onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })} /></label><label className="grid gap-1.5 text-sm font-semibold">Aliases <span className="text-xs font-normal text-muted">Separate names with commas.</span><input className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={editForm.aliases} onChange={(event) => setEditForm({ ...editForm, aliases: event.target.value })} placeholder="Nickname, alternate spelling" /></label>{modalError && <p role="alert" className="text-sm text-dena">{modalError}</p>}<Button disabled={busy}><Save size={14} /> Save changes</Button></form></DialogContent></Dialog>
    <Dialog open={mergeOpen} onOpenChange={(open) => { setModalError(''); setMergeOpen(open) }}><DialogContent><DialogHeader><DialogTitle>Merge duplicate contact</DialogTitle><DialogDescription>Existing entries are preserved and both balances become one. You cannot undo this contact merge.</DialogDescription></DialogHeader><form className="grid gap-4" onSubmit={mergeDuplicate}><label className="grid gap-2 text-sm font-semibold">Search another active contact<input className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={mergeSearch} onChange={(event) => setMergeSearch(event.target.value)} placeholder="Name, alias or phone" /></label><label className="grid gap-2 text-sm font-semibold">Merge this contact into {contact.name}<select required className="h-10 rounded-md border border-line bg-surface px-3 font-normal" value={duplicateId} onChange={(event) => setDuplicateId(event.target.value)}><option value="">Choose duplicate</option>{mergeCandidates.map((candidate) => <option key={candidate._id} value={candidate._id}>{candidate.name} · {candidate.phone || 'No phone'}</option>)}</select></label>{modalError && <p role="alert" className="text-sm text-dena">{modalError}</p>}<Button disabled={busy || !duplicateId}><Combine size={14} /> Merge while preserving entries</Button></form></DialogContent></Dialog>
    <Dialog open={reminderOpen} onOpenChange={setReminderOpen}><DialogContent><DialogHeader><DialogTitle>Payment reminder preview</DialogTitle><DialogDescription>Review the contact, amount and message before sending it. One reminder per contact is allowed every 24 hours.</DialogDescription></DialogHeader>{reminderBusy && !reminderPreview ? <p className="text-sm text-muted">Preparing preview…</p> : reminderPreview ? <div className="grid gap-3"><div className="rounded-lg border border-line bg-surface-muted p-3"><p className="text-xs font-semibold text-muted">To</p><p className="text-sm font-bold">{reminderPreview.contact.name} · {reminderPreview.contact.phone}</p><p className="mt-2 text-xs font-semibold text-muted">Outstanding Lena</p><p className="text-lg font-extrabold text-lena">{formatIndianPaise(reminderPreview.balancePaise)}</p><p className="mt-3 whitespace-pre-wrap rounded-md border border-line bg-surface p-3 text-sm leading-6">{reminderPreview.message}</p></div>{reminderError && <p role="alert" className="text-sm text-dena">{reminderError}</p>}{reminderPreview.sent ? <p className="text-sm font-semibold text-lena">Reminder sent. The next reminder is available after 24 hours.</p> : !reminderPreview.canSend ? <p className="text-sm text-pending">A reminder was sent recently. You can send another after {new Date(reminderPreview.nextAvailableAt).toLocaleString('en-IN')}.</p> : <Button disabled={reminderBusy || !reminderPreview.canSend} onClick={confirmReminder}><BellRing size={14} /> {reminderBusy ? 'Sending…' : 'Confirm and send on WhatsApp'}</Button>}</div> : <p role="alert" className="text-sm text-dena">{reminderError}</p>}</DialogContent></Dialog>
  </div>
}

export default ContactLedgerPage
