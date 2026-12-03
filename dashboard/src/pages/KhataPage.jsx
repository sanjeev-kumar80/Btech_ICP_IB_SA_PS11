import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, AudioLines, MessageSquareText, Plus, Smartphone, Undo2, UserRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router-dom'
import { z } from 'zod'
import { fetchContactEntries, createEntry, undoEntry } from '../services/dashboardData.js'
import { mockContacts } from '../services/mockData.js'
import api from '../services/api.js'
import { USE_MOCK_DATA } from '../services/mockData.js'
import { BalanceChip } from '../components/ui/balance-chip.jsx'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'

const entrySchema = z.object({
  type: z.enum(['ADD_CREDIT', 'PAYMENT_RECEIVED', 'ADD_DEBIT', 'PAYMENT_MADE']),
  amountRupees: z.coerce.number().positive('Enter an amount'),
  note: z.string().trim().max(500).optional().default(''),
})

function SourceIcon({ source }) {
  if (source === 'voice') return <AudioLines size={16} />
  if (source === 'whatsapp') return <Smartphone size={16} />
  if (source === 'text') return <MessageSquareText size={16} />
  return <UserRound size={16} />
}

function KhataPage() {
  const { id } = useParams()
  const [contact, setContact] = useState(null)
  const [entries, setEntries] = useState([])
  const [balance, setBalance] = useState(0)
  const [state, setState] = useState('loading')
  const [open, setOpen] = useState(false)
  const [undoing, setUndoing] = useState('')
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(entrySchema),
    defaultValues: { type: 'ADD_CREDIT', amountRupees: '', note: '' },
  })

  const load = useCallback(async () => {
    setState('loading')
    try {
      if (USE_MOCK_DATA) {
        setContact(mockContacts.find((item) => item._id === id) || null)
      } else {
        const { data } = await api.get('/contacts', { params: { page: 1, limit: 100 } })
        setContact(data.items.find((item) => item._id === id) || null)
      }
      const result = await fetchContactEntries(id)
      setEntries(result.items)
      setBalance(result.balancePaise)
      setState('ready')
    } catch {
      setState('error')
    }
  }, [id])

  useEffect(() => {
    const timeout = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timeout)
  }, [load])

  async function onAdd(values) {
    await createEntry(id, {
      type: values.type,
      amountPaise: Math.round(values.amountRupees * 100),
      note: values.note,
    })
    reset()
    setOpen(false)
    await load()
  }

  async function handleUndo(entryId) {
    setUndoing(entryId)
    try {
      await undoEntry(entryId)
      await load()
    } finally {
      setUndoing('')
    }
  }

  let runningPaise = balance
  const runningRows = [...entries].map((entry) => {
    const row = { ...entry, runningPaise }
    runningPaise -= (entry.direction || 0) * entry.amountPaise
    return row
  })

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><Link to="/contacts" className="mb-3 inline-flex items-center gap-2 text-xs font-bold text-primary"><ArrowLeft size={15} /> All contacts</Link><p className="text-xs font-bold uppercase tracking-widest text-lena">Khata notebook</p><h1 className="mt-2 text-2xl font-extrabold text-ink">{contact?.name || 'Customer khata'}</h1></div>
        {contact && <BalanceChip direction={(balance || 0) >= 0 ? 'lena' : 'dena'} paise={Math.abs(balance)} />}
      </div>

      {state === 'error' ? <ErrorState title="Khata unavailable" message="The customer ledger could not be loaded." onRetry={load} /> : (
        <>
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3"><div><CardTitle>Append-only ledger</CardTitle><p className="mt-1 text-xs text-muted">Newest entries appear first.</p></div>
              <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm"><Plus size={15} /> Add entry</Button></DialogTrigger><DialogContent>
                <DialogHeader><DialogTitle>Add ledger entry</DialogTitle><DialogDescription>Record a Lena or Dena amount for {contact?.name || 'this customer'}.</DialogDescription></DialogHeader>
                <form className="grid gap-4" onSubmit={handleSubmit(onAdd)}>
                  <label className="grid gap-1.5 text-sm font-semibold">Entry type<select {...register('type')} className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal"><option value="ADD_CREDIT">Udhaar diya / Lena</option><option value="PAYMENT_RECEIVED">Payment received / Dena</option><option value="ADD_DEBIT">Dena entry</option><option value="PAYMENT_MADE">Payment made / Lena</option></select></label>
                  <label className="grid gap-1.5 text-sm font-semibold">Amount in ₹<input {...register('amountRupees')} type="number" min="0.01" step="0.01" className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal" placeholder="100" />{errors.amountRupees && <span className="text-xs font-normal text-dena">{errors.amountRupees.message}</span>}</label>
                  <label className="grid gap-1.5 text-sm font-semibold">Note<input {...register('note')} className="h-11 rounded-md border border-line bg-white px-3 text-sm font-normal" placeholder="Doodh, kirana..." /></label>
                  <Button type="submit" disabled={isSubmitting} className="w-full">{isSubmitting ? 'Saving…' : 'Save entry'}</Button>
                </form>
              </DialogContent></Dialog>
            </CardHeader>
            <CardContent>
              {state === 'loading' ? <div className="grid gap-3">{[1,2,3].map((item) => <Skeleton className="h-20" key={item} />)}</div> : runningRows.length ? (
                <div className="relative grid gap-0 before:absolute before:left-[17px] before:top-5 before:h-[calc(100%-40px)] before:w-px before:bg-line">
                  {runningRows.map((entry) => (
                    <article className="relative grid grid-cols-[34px_minmax(0,1fr)] gap-3 pb-5" key={entry._id}>
                      <span className="z-10 grid size-9 place-items-center rounded-full border border-line bg-paper text-primary"><SourceIcon source={entry.source} /></span>
                      <div className="min-w-0 rounded-md border border-line bg-white p-3">
                        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold text-muted">{new Date(entry.date).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p><p className="mt-1 break-words text-sm font-bold text-ink">{entry.note || entry.type.replaceAll('_', ' ').toLowerCase()}</p></div><Badge variant={entry.direction >= 0 ? 'lena' : 'dena'}>{entry.direction >= 0 ? '+' : '-'}₹{(entry.amountPaise / 100).toLocaleString('en-IN')}</Badge></div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2"><span className="text-xs text-muted">Running balance: <b className="text-ink">₹{(entry.runningPaise / 100).toLocaleString('en-IN')}</b></span>{entry.type !== 'REVERSAL' && !entry.reversed && <Button variant="outline" size="sm" disabled={undoing === entry._id} onClick={() => handleUndo(entry._id)}><Undo2 size={13} />{undoing === entry._id ? 'Undoing…' : 'Undo'}</Button>}</div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : <EmptyState title="No entries yet" description="Add the first manual ledger entry or wait for a WhatsApp note." />}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

export default KhataPage
