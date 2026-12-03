import { useCallback, useEffect, useState } from 'react'
import { Download, Printer, RefreshCw } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button } from '../components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.jsx'
import { EmptyState } from '../components/ui/empty-state.jsx'
import { ErrorState } from '../components/ui/error-state.jsx'
import { fetchReports, downloadReportCsv } from '../services/dashboardData.js'
import { formatIndianPaise } from '../lib/utils.js'

const emptyReport = { aging: [], monthly: [], duesByCustomer: [], totals: { lenaPaise: 0, denaPaise: 0, netPaise: 0 } }

export default function ReportsPage() {
  const [report, setReport] = useState(emptyReport)
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try { setReport({ ...emptyReport, ...(await fetchReports()) }); setState('ready'); setError('') }
    catch (requestError) { setError(requestError.message || 'Report data could not be loaded.'); setState('error') }
  }, [])
  // load changes state only after the report request completes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])
  async function exportCsv() { try { await downloadReportCsv() } catch (requestError) { setError(requestError.message || 'CSV export failed.') } }

  return <div className="grid gap-6 print:gap-4">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Shop performance</p><h1 className="mt-2 text-2xl font-extrabold">Reports</h1><p className="mt-1 text-sm text-muted">Owner ledger totals, customer balances and transaction trends.</p></div><div className="flex gap-2 print:hidden"><Button variant="outline" onClick={load} disabled={state === 'loading'}><RefreshCw size={14} /> Refresh</Button><Button variant="outline" onClick={() => window.print()}><Printer size={14} /> Save PDF</Button><Button onClick={exportCsv}><Download size={14} /> Export CSV</Button></div></div>
    {error && <p role="alert" className="rounded-md bg-dena-soft p-3 text-sm text-dena">{error}</p>}
    {state === 'error' ? <ErrorState message={error} onRetry={load} /> : <>
      <section className="grid gap-3 sm:grid-cols-3">{[['Total Lena', report.totals.lenaPaise, 'Customers owe you', 'text-lena'], ['Total Dena', report.totals.denaPaise, 'You owe customers', 'text-dena'], ['Net balance', report.totals.netPaise, 'Lena minus Dena', 'text-ink']].map(([label, value, hint, tone]) => <Card key={label}><CardContent className="p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className={`mt-2 text-xl font-extrabold tabular-nums ${tone}`}>{state === 'loading' ? '…' : formatIndianPaise(value)}</p><p className="mt-1 text-[11px] text-muted">{hint}</p></CardContent></Card>)}</section>
      <div className="grid gap-5 lg:grid-cols-2"><Card><CardHeader><CardTitle>Dues by age</CardTitle><p className="text-xs text-muted">Open Lena balances grouped by oldest outstanding entry.</p></CardHeader><CardContent>{state === 'loading' ? <p className="text-sm text-muted">Loading…</p> : report.aging?.length ? <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.aging}><CartesianGrid stroke="var(--app-line)" vertical={false} /><XAxis dataKey="bucket" tick={{ fill: 'var(--app-muted)', fontSize: 11 }} /><YAxis tick={{ fill: 'var(--app-muted)', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(value / 100)}`} /><Tooltip formatter={(value) => formatIndianPaise(value)} contentStyle={{ background: 'var(--app-surface)', borderColor: 'var(--app-line)', borderRadius: 12 }} /><Bar dataKey="amountPaise" fill="var(--app-pending)" name="Outstanding" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No aged dues yet" description="Aging buckets will appear once transactions are recorded." />}</CardContent></Card>
        <Card><CardHeader><CardTitle>Monthly credit and collections</CardTitle><p className="text-xs text-muted">Ledger activity for the last six months.</p></CardHeader><CardContent>{state === 'loading' ? <p className="text-sm text-muted">Loading…</p> : report.monthly?.length ? <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.monthly}><CartesianGrid stroke="var(--app-line)" vertical={false} /><XAxis dataKey="month" tick={{ fill: 'var(--app-muted)', fontSize: 11 }} /><YAxis tick={{ fill: 'var(--app-muted)', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(value / 100)}`} /><Tooltip formatter={(value) => formatIndianPaise(value)} contentStyle={{ background: 'var(--app-surface)', borderColor: 'var(--app-line)', borderRadius: 12 }} /><Bar dataKey="creditPaise" fill="var(--app-lena)" name="Credit" radius={[4, 4, 0, 0]} /><Bar dataKey="collectionPaise" fill="var(--app-primary)" name="Collections" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No monthly activity yet" description="Monthly totals will appear after your first entries." />}</CardContent></Card></div>
      <Card><CardHeader><CardTitle>Customer-wise balances</CardTitle><p className="text-xs text-muted">Largest open balances, up to 20 customers.</p></CardHeader><CardContent className="grid gap-2">{report.duesByCustomer?.length ? report.duesByCustomer.map((contact) => <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-2 last:border-0" key={contact._id}><div><p className="text-sm font-semibold">{contact.name}</p><p className="text-xs text-muted">{contact.phone || 'No phone number'}</p></div><span className={`font-bold tabular-nums ${contact.balancePaise > 0 ? 'text-lena' : 'text-dena'}`}>{contact.balancePaise > 0 ? 'Lena ' : 'Dena '}{formatIndianPaise(Math.abs(contact.balancePaise))}</span></div>) : <EmptyState title="No customer balances" description="Balances will appear after you add ledger entries." />}</CardContent></Card>
    </>}
    <p className="hidden text-center text-xs text-muted print:block">Generated from the owner ledger · {new Date().toLocaleDateString('en-IN')}</p>
  </div>
}
