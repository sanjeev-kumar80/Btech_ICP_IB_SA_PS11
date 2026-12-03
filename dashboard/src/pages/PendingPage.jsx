import { useCallback, useEffect, useState } from 'react'
import { Check, Clock3 } from 'lucide-react'
import { confirmPending, fetchPending } from '../services/dashboardData.js'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'

function expiryLabel(expiresAt) {
  const remaining = expiresAt ? new Date(expiresAt).getTime() - Date.now() : 0
  if (remaining <= 0) return 'Expired'
  const minutes = Math.floor(remaining / 60000)
  const seconds = Math.floor((remaining % 60000) / 1000)
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function PendingPage() {
  const [items, setItems] = useState([])
  const [state, setState] = useState('loading')
  const [confirming, setConfirming] = useState('')
  const [, setTick] = useState(0)

  const load = useCallback(async () => {
    setState('loading')
    try {
      const data = await fetchPending()
      setItems(data.items || [])
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    const timeout = window.setTimeout(() => { void load() }, 0)
    const clock = window.setInterval(() => setTick((tick) => tick + 1), 1000)
    return () => {
      window.clearTimeout(timeout)
      window.clearInterval(clock)
    }
  }, [load])

  async function handleConfirm(id) {
    setConfirming(id)
    try {
      await confirmPending(id)
      await load()
    } catch {
      setState('error')
    } finally {
      setConfirming('')
    }
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div><p className="text-xs font-bold uppercase tracking-widest text-pending">Needs owner review</p><h1 className="mt-2 text-2xl font-extrabold text-ink">Pending confirmations</h1><p className="mt-1 text-sm text-muted">Confirm or reject uncertain ledger actions.</p></div>
      {state === 'loading' ? <div className="grid gap-3">{[1,2,3].map((item) => <Skeleton className="h-32" key={item} />)}</div> : state === 'error' ? <ErrorState title="Pending actions unavailable" onRetry={load} /> : items.length ? (
        <div className="grid gap-3">{items.map((item) => (
          <Card key={item._id}><CardHeader className="flex-row items-start justify-between gap-3"><div><CardTitle>{item.prompt || item.proposal?.type || 'Confirm ledger action'}</CardTitle><p className="mt-1 text-xs text-muted">Created {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : 'recently'}</p></div><Badge variant="pending"><Clock3 size={12} /> {expiryLabel(item.expiresAt)}</Badge></CardHeader><CardContent className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-xl text-sm text-ink">{item.options?.length ? `Choose one of: ${item.options.join(', ')}` : 'Review the proposed ledger update before confirming.'}</p><Button disabled={confirming === item._id} onClick={() => handleConfirm(item._id)}><Check size={15} />{confirming === item._id ? 'Confirming…' : 'Confirm'}</Button></CardContent></Card>
        ))}</div>
      ) : <EmptyState icon={Check} title="Nothing pending" description="There are no actions waiting for confirmation." />}
    </div>
  )
}

export default PendingPage
