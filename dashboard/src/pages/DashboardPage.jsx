import { useEffect, useState } from 'react'
import { ArrowRight, AudioLines, Clock3, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import PendingChart from '../components/dashboard/PendingChart.jsx'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { DataTable } from '../components/ui/data-table.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'
import { BalanceChip } from '../components/ui/balance-chip.jsx'
import { fetchContacts, fetchPending, fetchVoiceNotes } from '../services/dashboardData.js'
import { formatIndianPaise } from '../lib/utils.js'

function DashboardPage() {
  const [overview, setOverview] = useState({ contacts: [], pending: [], voiceNotes: [] })
  const [state, setState] = useState('loading')

  useEffect(() => {
    let active = true
    Promise.all([fetchContacts(), fetchPending(), fetchVoiceNotes()]).then(([contactsData, pendingData, voiceData]) => {
      if (!active) return
      setOverview({ contacts: contactsData.items, pending: pendingData.items, voiceNotes: voiceData.items })
      setState('ready')
    }).catch(() => {
      if (active) setState('error')
    })
    return () => { active = false }
  }, [])

  function retryOverview() {
    setState('loading')
    Promise.all([fetchContacts(), fetchPending(), fetchVoiceNotes()]).then(([contactsData, pendingData, voiceData]) => {
      setOverview({ contacts: contactsData.items, pending: pendingData.items, voiceNotes: voiceData.items })
      setState('ready')
    }).catch(() => setState('error'))
  }

  const recentContacts = overview.contacts.slice(0, 5)
  const lenaPaise = overview.contacts.reduce((total, contact) => total + Math.max(contact.balancePaise || 0, 0), 0)
  const denaPaise = overview.contacts.reduce((total, contact) => total + Math.abs(Math.min(contact.balancePaise || 0, 0)), 0)
  const topDues = [...overview.contacts].filter((contact) => (contact.balancePaise || 0) > 0).sort((a, b) => b.balancePaise - a.balancePaise).slice(0, 4)
  const recentVoiceNotes = overview.voiceNotes.slice(0, 4)
  const contactColumns = [
    { key: 'name', header: 'Customer', cell: (contact) => <span className="font-semibold">{contact.name}</span> },
    { key: 'phone', header: 'Phone', cell: (contact) => contact.phone || <span className="text-muted">Not added</span> },
    { key: 'createdAt', header: 'Added', cell: (contact) => contact.createdAt ? new Date(contact.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' },
  ]

  return (
    <div className="grid gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.1em] text-lena">Aaj ka hisaab</p><h1 className="mt-2 text-2xl font-extrabold text-ink sm:text-[28px]">Overview</h1><p className="mt-1 text-sm text-muted">A clear view of your shop ledger.</p></div>
        <Button asChild variant="outline"><Link to="/contacts">View contacts <ArrowRight size={15} /></Link></Button>
      </div>

      {state === 'error' ? <ErrorState title="Dashboard data unavailable" message="The API could not load your contacts and pending actions." onRetry={retryOverview} /> : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ledger summary">
            <Card><CardContent className="flex items-center justify-between p-5">
              <div><p className="text-xs font-semibold text-muted">Total Lena</p>{state === 'loading' ? <Skeleton className="mt-3 h-8 w-24" /> : <p className="mt-2 text-2xl font-extrabold tabular-nums text-lena">{formatIndianPaise(lenaPaise)}</p>}<p className="mt-1 text-[11px] text-muted">You will get</p></div>
              <span className="grid size-11 place-items-center rounded-lg bg-[#edf7ef] text-lena"><TrendingUp size={20} /></span>
            </CardContent></Card>
            <Card><CardContent className="flex items-center justify-between p-5">
              <div><p className="text-xs font-semibold text-muted">Total Dena</p>{state === 'loading' ? <Skeleton className="mt-3 h-8 w-24" /> : <p className="mt-2 text-2xl font-extrabold tabular-nums text-dena">{formatIndianPaise(denaPaise)}</p>}<p className="mt-1 text-[11px] text-muted">You will give</p></div>
              <span className="grid size-11 place-items-center rounded-lg bg-[#fdf0ef] text-dena"><TrendingDown size={20} /></span>
            </CardContent></Card>
            <Card><CardContent className="flex items-center justify-between p-5">
              <div><p className="text-xs font-semibold text-muted">Customers</p>{state === 'loading' ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 text-2xl font-extrabold tabular-nums text-ink">{overview.contacts.length}</p>}<p className="mt-1 text-[11px] text-muted">Saved contacts</p></div>
              <span className="grid size-11 place-items-center rounded-lg bg-[#edf1fa] text-primary"><Users size={20} /></span>
            </CardContent></Card>
            <Card><CardContent className="flex items-center justify-between p-5">
              <div><p className="text-xs font-semibold text-muted">Awaiting confirmation</p>{state === 'loading' ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 text-2xl font-extrabold tabular-nums text-ink">{overview.pending.length}</p>}<p className="mt-1 text-[11px] text-muted">Open WhatsApp actions</p></div>
              <span className="grid size-11 place-items-center rounded-lg bg-[#fff7e6] text-pending"><Clock3 size={20} /></span>
            </CardContent></Card>
          </section>

          <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <Card>
              <CardHeader><CardTitle>Top Lena dues</CardTitle><p className="mt-1 text-xs text-muted">Customers with the highest balances to collect.</p></CardHeader>
              <CardContent className="grid gap-3">
                {state === 'loading' ? [1, 2, 3].map((item) => <Skeleton className="h-14" key={item} />) : topDues.length ? topDues.map((contact) => (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-[#fffdf8] px-3 py-2.5" key={contact._id}><div><p className="text-sm font-bold text-ink">{contact.name}</p><p className="text-[11px] text-muted">{contact.phone || 'Phone not added'}</p></div><BalanceChip direction="lena" paise={contact.balancePaise} /></div>
                )) : <EmptyState title="No Lena dues" description="No positive customer balances are recorded." />}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recent voice notes</CardTitle><p className="mt-1 text-xs text-muted">Latest WhatsApp audio and text decisions.</p></CardHeader>
              <CardContent className="grid gap-3">
                {state === 'loading' ? [1, 2, 3].map((item) => <Skeleton className="h-14" key={item} />) : recentVoiceNotes.length ? recentVoiceNotes.map((note) => (
                  <div className="flex items-start gap-3 rounded-md border border-line px-3 py-2.5" key={note._id}><span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#edf1fa] text-primary"><AudioLines size={16} /></span><div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs leading-5 text-ink">{note.transcript}</p><div className="mt-1 flex flex-wrap items-center gap-2"><Badge variant={note.status === 'APPLIED' ? 'lena' : note.status === 'AWAITING_CONFIRMATION' ? 'pending' : 'muted'}>{note.status.replaceAll('_', ' ').toLowerCase()}</Badge><span className="text-[10px] text-muted">{new Date(note.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div></div></div>
                )) : <EmptyState icon={AudioLines} title="No voice notes yet" description="Incoming voice and text messages will appear here." />}
              </CardContent>
            </Card>
          </div>

          {state === 'loading' ? <Skeleton className="h-[330px] rounded-lg" /> : <PendingChart items={overview.pending} />}

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div><CardTitle>Customers</CardTitle><p className="mt-1 text-xs text-muted">Recently added to your khata</p></div>
              <Badge variant="muted">{overview.contacts.length} total</Badge>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {state === 'loading' ? <div className="grid gap-3 px-5 pb-5">{[1, 2, 3].map((item) => <Skeleton className="h-10" key={item} />)}</div> : (
                <DataTable columns={contactColumns} data={recentContacts} emptyState={<EmptyState icon={Users} title="No customers yet" description="Add a customer to start keeping their balance in your khata." />} />
              )}
            </CardContent>
            {overview.contacts.length > 5 && <div className="border-t border-line p-4 text-right"><Button asChild size="sm" variant="ghost"><Link to="/contacts">All contacts <ArrowRight size={14} /></Link></Button></div>}
          </Card>
        </>
      )}
    </div>
  )
}

export default DashboardPage