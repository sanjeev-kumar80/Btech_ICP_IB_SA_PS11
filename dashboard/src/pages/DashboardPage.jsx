import { useCallback, useEffect, useState } from 'react'
import { Activity, ArrowRight, AudioLines, Clock3, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import PendingChart from '../components/dashboard/PendingChart.jsx'
import MonthlyChart from '../components/dashboard/MonthlyChart.jsx'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { DataTable } from '../components/ui/data-table.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'
import { BalanceChip } from '../components/ui/balance-chip.jsx'
import { fetchDashboardSummary, fetchHealth, fetchSettings, fetchWhatsAppStatus } from '../services/dashboardData.js'
import { formatIndianPaise } from '../lib/utils.js'

const defaults = { totals: { lenaPaise: 0, denaPaise: 0 }, contactCount: 0, pendingCount: 0, pendingItems: [], todayTransactions: 0, topDues: [], recentContacts: [], recentEntries: [], recentVoiceNotes: [], monthly: [] }

export default function DashboardPage() {
  const [summary, setSummary] = useState(defaults)
  const [services, setServices] = useState(null)
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [overview, settings, whatsapp] = await Promise.all([fetchDashboardSummary(), fetchSettings(), fetchWhatsAppStatus()])
      const health = await fetchHealth(settings.ollamaModel)
      setSummary({ ...defaults, ...overview }); setServices({ ...health, whatsapp: whatsapp.state?.toLowerCase() || 'disconnected' }); setState('ready'); setError('')
    } catch (requestError) { setError(requestError.message || 'Dashboard could not load.'); setState('error') }
  }, [])

  // load changes state only after its dashboard requests complete.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  const entryColumns = [
    { key: 'contact', header: 'Contact', cell: (entry) => <span className="font-semibold">{entry.contactId?.name || 'Unknown contact'}</span> },
    { key: 'type', header: 'Transaction', cell: (entry) => entry.type?.replaceAll('_', ' ') || 'Entry' },
    { key: 'amount', header: 'Amount', cell: (entry) => <span className={entry.direction > 0 ? 'font-bold text-lena' : 'font-bold text-dena'}>{entry.direction > 0 ? '+' : '−'}{formatIndianPaise(entry.amountPaise)}</span> },
    { key: 'date', header: 'Date', cell: (entry) => new Date(entry.date || entry.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) },
  ]

  const cards = [
    { label: 'Total Lena', value: formatIndianPaise(summary.totals?.lenaPaise || 0), hint: 'Customers owe you', icon: TrendingUp, tone: 'lena' },
    { label: 'Total Dena', value: formatIndianPaise(summary.totals?.denaPaise || 0), hint: 'You owe customers', icon: TrendingDown, tone: 'dena' },
    { label: 'Customers', value: summary.contactCount, hint: 'Active contacts', icon: Users, tone: 'primary' },
    { label: 'Today’s entries', value: summary.todayTransactions, hint: `${summary.pendingCount} awaiting approval`, icon: Clock3, tone: 'pending' },
  ]

  return <div className="grid gap-6 lg:gap-7">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-lena">Shop overview</p><h1 className="mt-2 text-2xl font-extrabold text-ink sm:text-[28px]">Your khata, at a glance</h1><p className="mt-1 text-sm text-muted">Live totals and activity from your owner account.</p></div><Button asChild variant="outline"><Link to="/contacts">Open contacts <ArrowRight size={15} /></Link></Button></div>

    {state === 'error' ? <ErrorState title="Dashboard data unavailable" message={error} onRetry={load} /> : <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ledger summary">{cards.map(({ label, value, hint, icon: Icon, tone }) => <Card key={label}><CardContent className="flex items-center justify-between gap-3 p-5"><div className="min-w-0"><p className="text-xs font-semibold text-muted">{label}</p>{state === 'loading' ? <Skeleton className="mt-3 h-8 w-28" /> : <p className={`mt-2 truncate text-2xl font-extrabold tabular-nums ${tone === 'lena' ? 'text-lena' : tone === 'dena' ? 'text-dena' : tone === 'pending' ? 'text-pending' : 'text-ink'}`}>{value}</p>}<p className="mt-1 text-[11px] text-muted">{hint}</p></div><span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone === 'lena' ? 'bg-lena-soft text-lena' : tone === 'dena' ? 'bg-dena-soft text-dena' : tone === 'pending' ? 'bg-pending-soft text-pending' : 'bg-primary-soft text-primary'}`}><Icon size={20} /></span></CardContent></Card>)}</section>

      <Card><CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row"><div><CardTitle>Local services</CardTitle><p className="mt-1 text-xs text-muted">Status of the services used by this shop.</p></div><Button asChild size="sm" variant="outline"><Link to="/connect">Manage connections <ArrowRight size={14} /></Link></Button></CardHeader><CardContent className="flex flex-wrap gap-2">{['database', 'whatsapp', 'ollama', 'stt'].map((name) => { const value = services?.[name] || 'checking'; const good = value === 'ready' || value === 'connected'; return <Badge key={name} variant={good ? 'success' : value === 'qr' ? 'warning' : 'muted'}><span className={`mr-1.5 inline-block size-1.5 rounded-full ${good ? 'bg-lena' : value === 'qr' ? 'bg-pending' : 'bg-muted'}`} />{name === 'stt' ? 'Speech service' : name[0].toUpperCase() + name.slice(1)}: {value}</Badge> })}</CardContent></Card>

      <div className="grid gap-5 xl:grid-cols-2"><Card><CardHeader><CardTitle>Customers with Lena due</CardTitle><p className="text-xs text-muted">Highest open customer balances.</p></CardHeader><CardContent className="grid gap-2">{state === 'loading' ? [1, 2, 3].map((i) => <Skeleton className="h-14" key={i} />) : summary.topDues.length ? summary.topDues.map((contact) => <Link to={`/contacts/${contact._id}`} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-muted/50 px-3 py-2.5 hover:bg-surface-muted" key={contact._id}><div className="min-w-0"><p className="truncate text-sm font-bold text-ink">{contact.name}</p><p className="text-[11px] text-muted">{contact.phone || 'Phone not added'}</p></div><BalanceChip direction="lena" paise={contact.balancePaise} /></Link>) : <EmptyState icon={Users} title="No outstanding Lena balances" description="Customer dues will show here as transactions are recorded." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Pending approvals</CardTitle><p className="text-xs text-muted">Items waiting for your review.</p></CardHeader><CardContent>{state === 'loading' ? <Skeleton className="h-56" /> : <PendingChart items={summary.pendingItems} />}</CardContent><div className="border-t border-line px-5 py-3 text-right"><Button asChild size="sm" variant="ghost"><Link to="/pending">Review actions <ArrowRight size={14} /></Link></Button></div></Card></div>

      <MonthlyChart items={summary.monthly} loading={state === 'loading'} />
      <Card><CardHeader className="flex-row items-center justify-between"><div><CardTitle>Recent transactions</CardTitle><p className="mt-1 text-xs text-muted">Latest changes recorded in your append-only ledger.</p></div><Activity className="text-muted" size={18} /></CardHeader><CardContent className="px-0 pb-0">{state === 'loading' ? <div className="grid gap-3 px-5 pb-5">{[1, 2, 3].map((i) => <Skeleton className="h-10" key={i} />)}</div> : <DataTable columns={entryColumns} data={summary.recentEntries} emptyState={<EmptyState icon={Activity} title="No transactions yet" description="Add an entry on a contact khata or send a WhatsApp note." />} />}</CardContent></Card>
      <div className="grid gap-5 xl:grid-cols-2"><Card><CardHeader className="flex-row items-center justify-between"><div><CardTitle>Recent voice notes</CardTitle><p className="mt-1 text-xs text-muted">WhatsApp transcription and decision history.</p></div><AudioLines className="text-muted" size={18} /></CardHeader><CardContent className="grid gap-2">{state === 'loading' ? [1, 2, 3].map((i) => <Skeleton className="h-14" key={i} />) : summary.recentVoiceNotes.length ? summary.recentVoiceNotes.map((note) => <div className="flex items-start gap-3 rounded-lg border border-line p-3" key={note._id}><span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><AudioLines size={16} /></span><div className="min-w-0 flex-1"><p className="line-clamp-2 break-words text-xs leading-5 text-ink">{note.transcript || 'Transcript not available'}</p><div className="mt-1 flex flex-wrap items-center gap-2"><Badge variant={note.status === 'APPLIED' ? 'success' : note.status === 'FAILED' ? 'danger' : 'warning'}>{note.status?.replaceAll('_', ' ')}</Badge><span className="text-[10px] text-muted">{new Date(note.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div></div></div>) : <EmptyState icon={AudioLines} title="No voice notes yet" description="Incoming WhatsApp messages will be listed here." />}</CardContent><div className="border-t border-line px-5 py-3 text-right"><Button asChild size="sm" variant="ghost"><Link to="/voice-log">Open voice log <ArrowRight size={14} /></Link></Button></div></Card>
        <Card><CardHeader><CardTitle>Recently added customers</CardTitle><p className="text-xs text-muted">Your latest customer records.</p></CardHeader><CardContent className="grid gap-2">{state === 'loading' ? [1, 2, 3].map((i) => <Skeleton className="h-14" key={i} />) : summary.recentContacts.length ? summary.recentContacts.map((contact) => <Link to={`/contacts/${contact._id}`} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 hover:bg-surface-muted" key={contact._id}><div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary">{contact.name?.slice(0, 1)?.toUpperCase()}</span><div className="min-w-0"><p className="truncate text-sm font-semibold">{contact.name}</p><p className="text-[11px] text-muted">{contact.phone || 'No phone number'}</p></div></div><span className="text-xs text-muted">{new Date(contact.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></Link>) : <EmptyState icon={Users} title="No customers yet" description="Add your first contact to start a khata." />}</CardContent></Card></div>
    </>}
  </div>
}
