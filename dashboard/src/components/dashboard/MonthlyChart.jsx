import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.jsx'
import { EmptyState } from '../ui/empty-state.jsx'
import { Skeleton } from '../ui/skeleton.jsx'
import { formatIndianPaise } from '../../lib/utils.js'

export default function MonthlyChart({ items = [], loading = false }) {
  return <Card><CardHeader><CardTitle>Monthly credit and collections</CardTitle><p className="text-xs text-muted">Money added to khata compared with payments received.</p></CardHeader><CardContent>{loading ? <Skeleton className="h-64" /> : !items.length ? <EmptyState title="No monthly activity yet" description="Monthly totals will appear when you start recording transactions." /> : <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={items} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}><CartesianGrid stroke="var(--app-line)" vertical={false} /><XAxis dataKey="month" tick={{ fill: 'var(--app-muted)', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: 'var(--app-muted)', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(value / 100)}`} axisLine={false} tickLine={false} width={55} /><Tooltip formatter={(value) => formatIndianPaise(value)} contentStyle={{ background: 'var(--app-surface)', borderColor: 'var(--app-line)', borderRadius: 12 }} /><Bar dataKey="creditPaise" fill="var(--app-lena)" name="Credit / udhaar" radius={[4, 4, 0, 0]} /><Bar dataKey="collectionPaise" fill="var(--app-primary)" name="Payments received" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>}</CardContent></Card>
}
