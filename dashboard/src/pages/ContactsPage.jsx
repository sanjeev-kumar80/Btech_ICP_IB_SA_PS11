import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Plus, Search, Users } from 'lucide-react'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { DataTable } from '../components/ui/data-table.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'
import { BalanceChip } from '../components/ui/balance-chip.jsx'
import { Link } from 'react-router-dom'
import { createContact, fetchContacts } from '../services/dashboardData.js'
import { useDebouncedValue } from '../hooks/useDebouncedValue.js'

function ContactsPage() {
  const [contacts, setContacts] = useState([])
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [state, setState] = useState('loading')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    let active = true
    fetchContacts(debouncedSearch, { page, limit: 20 })
      .then((data) => {
        if (!active) return
        setContacts(data.items || [])
        setTotalPages(data.totalPages || 1)
        setTotal(data.total || 0)
        setState('ready')
      })
      .catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [debouncedSearch, refresh, page])

  function retryContacts() {
    setState('loading')
    fetchContacts(debouncedSearch, { page, limit: 20 })
      .then((data) => {
        setContacts(data.items || [])
        setTotalPages(data.totalPages || 1)
        setTotal(data.total || 0)
        setState('ready')
      })
      .catch(() => setState('error'))
  }

  async function handleCreate(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await createContact(form)
      setOpen(false)
      setForm({ name: '', phone: '' })
      setPage(1)
      setRefresh((value) => value + 1)
    } catch (error) {
      setFormError(error.message || 'Could not save this contact.')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'name', header: 'Customer', cell: (contact) => <Link to={`/contacts/${contact._id}`} className="flex items-center gap-3 text-primary hover:underline"><span className="grid size-9 place-items-center rounded-full bg-[#edf1fa] text-xs font-bold">{contact.name?.slice(0, 1)?.toUpperCase()}</span><span className="font-semibold">{contact.name}</span></Link> },
    { key: 'phone', header: 'Phone number', cell: (contact) => contact.phone || <span className="text-muted">Not added</span> },
    { key: 'aliases', header: 'Aliases', cell: (contact) => contact.aliases?.length ? contact.aliases.join(', ') : <span className="text-muted">—</span> },
    { key: 'balance', header: 'Balance', cell: (contact) => <BalanceChip direction={(contact.balancePaise || 0) >= 0 ? 'lena' : 'dena'} paise={Math.abs(contact.balancePaise || 0)} /> },
  ]

  return (
    <div className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-widest text-lena">Khata ke naam</p><h1 className="mt-2 text-2xl font-extrabold text-ink sm:text-[28px]">Contacts</h1><p className="mt-1 text-sm text-muted">People whose balances you keep track of.</p></div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus size={16} /> Add contact</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add a customer</DialogTitle><DialogDescription>Save a name to use in your shop ledger.</DialogDescription></DialogHeader>
            <form className="grid gap-4" onSubmit={handleCreate}>
              <label className="grid gap-2 text-sm font-semibold">Name
                <input autoFocus className="h-10 rounded-md border border-line bg-white px-3 text-sm font-normal" required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Customer name" />
              </label>
              <label className="grid gap-2 text-sm font-semibold">Phone number <span className="font-normal text-muted">(optional)</span>
                <input className="h-10 rounded-md border border-line bg-white px-3 text-sm font-normal" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+91" />
              </label>
              {formError && <p className="text-sm text-dena" role="alert">{formError}</p>}
              <Button className="mt-1 w-full" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save contact'}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><CardTitle>Customer list</CardTitle><p className="mt-1 text-xs text-muted">Search by name, alias or phone number.</p></div>
          <label className="flex h-10 w-full items-center gap-2 rounded-md border border-line bg-white px-3 text-muted sm:max-w-75">
            <Search size={16} aria-hidden="true" /><span className="sr-only">Search contacts</span>
            <input className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-[#a0a4a1]" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search contacts" />
          </label>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {state === 'loading' ? <div className="grid gap-3 px-5 pb-5">{[1, 2, 3, 4].map((item) => <Skeleton className="h-12" key={item} />)}</div> : state === 'error' ? <ErrorState title="Contacts could not be loaded" onRetry={retryContacts} /> : (
            <DataTable columns={columns} data={contacts} emptyState={<EmptyState icon={Users} title={search ? 'No matching contacts' : 'Your khata is ready'} description={search ? 'Try another name or phone number.' : 'Add your first customer to get started.'} action={!search && <Button onClick={() => setOpen(true)} size="sm"><Plus size={14} /> Add contact</Button>} />} />
          )}
        </CardContent>
        {state === 'ready' && total > 0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3"><p className="text-xs text-muted">Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}</p><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft size={13} /> Previous</Button><Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next <ArrowRight size={13} /></Button></div></div>}
      </Card>
    </div>
  )
}

export default ContactsPage
