import { CheckCircle2, Copy, RefreshCw, Smartphone } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchWhatsAppStatus } from '../services/dashboardData.js'
import { Badge } from '../components/ui/badge.jsx'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { Skeleton } from '../components/ui/skeleton.jsx'


function WhatsAppPage() {
  const [status, setStatus] = useState(null)
  const [state, setState] = useState('loading')

  const inFlight = useRef(false)

  const load = useCallback(async (silent = false) => {
    if (inFlight.current) return
    inFlight.current = true
    if (!silent) setState('loading')
    try {
      setStatus(await fetchWhatsAppStatus())
      setState('ready')
    } catch {
      setState('error')
    } finally {
      inFlight.current = false
    }
  }, [])

  useEffect(() => {
    const initial = window.setTimeout(() => { void load(false) }, 0)
    const interval = window.setInterval(() => { void load(true) }, 5000)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(interval)
    }
  }, [load])

  return (
    <div className="grid min-w-0 gap-6">
      <div><p className="text-xs font-bold uppercase tracking-widest text-lena">Device connection</p><h1 className="mt-2 text-2xl font-extrabold text-ink">WhatsApp Connect</h1><p className="mt-1 text-sm text-muted">Link the shop WhatsApp number to Munim AI.</p></div>
      {state === 'loading' && !status ? <Skeleton className="h-96 rounded-lg" /> : state === 'error' ? <ErrorState title="Status unavailable" message="Could not poll WhatsApp connection status." onRetry={load} /> : !status ? <EmptyState icon={Smartphone} title="WhatsApp not configured" description="Connection status is not available yet." /> : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-[1fr_0.72fr]">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3"><div><CardTitle>Scan to link</CardTitle><p className="mt-1 text-xs text-muted">Open WhatsApp on your phone and scan the code.</p></div><Badge variant={status.state === 'CONNECTED' ? 'lena' : status.state === 'QR' ? 'pending' : 'muted'}>{status.state}</Badge></CardHeader>
            <CardContent>
              {status.state === 'CONNECTED' ? <div className="grid min-h-[280px] place-items-center text-center"><div><span className="mx-auto grid size-14 place-items-center rounded-full bg-[#edf7ef] text-lena"><CheckCircle2 size={28} /></span><h2 className="mt-4 text-lg font-bold">WhatsApp is connected</h2><p className="mt-1 text-sm text-muted">Voice notes can now update this shop ledger.</p></div></div> : status.state === 'QR' && status.qr ? <div className="grid min-h-[280px] place-items-center rounded-md border border-dashed border-line bg-white p-5"><img className="h-[220px] w-[220px] max-w-full object-contain" src={status.qr} alt="WhatsApp connection QR code" /></div> : <EmptyState icon={Smartphone} title="WhatsApp is disconnected" description="Real QR generation is not implemented. The backend will provide QR data when connection integration is added." />}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Connection details</CardTitle></CardHeader>
            <CardContent className="grid gap-4">
              <div className="rounded-md border border-line p-4"><p className="text-xs text-muted">Linked number</p><p className="mt-1 break-all text-base font-bold text-ink">{status.linkedNumber ? `+${status.linkedNumber}` : 'Not linked'}</p></div>
              <div className="rounded-md border border-line p-4"><p className="text-xs text-muted">Last checked</p><p className="mt-1 text-sm font-bold text-ink">{new Date(status.updatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p></div>
              {status.linkedNumber && <Button variant="outline" onClick={() => navigator.clipboard?.writeText(status.linkedNumber)}><Copy size={15} /> Copy number</Button>}
              <Button onClick={load} variant="secondary"><RefreshCw size={15} /> Refresh status</Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default WhatsAppPage
