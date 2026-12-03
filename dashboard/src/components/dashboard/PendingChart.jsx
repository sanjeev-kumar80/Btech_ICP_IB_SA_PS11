import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatIndianPaise } from '../../lib/utils.js'

export default function PendingChart({ items = [] }) {
  const data = items.slice(0, 6).map((item, index) => ({
    name: item.proposal?.name || item.options?.[0]?.name || `Action ${index + 1}`,
    amount: Number(item.proposal?.amountPaise || 0),
  }))
  if (!data.length) return <div className="grid h-56 place-items-center text-sm text-muted">No pending amounts to chart.</div>
  return <div className="h-56 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}><CartesianGrid stroke="var(--app-line)" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--app-muted)' }} axisLine={false} tickLine={false} /><YAxis hide /><Tooltip formatter={(value) => formatIndianPaise(value)} contentStyle={{ background: 'var(--app-surface)', borderColor: 'var(--app-line)', borderRadius: 12 }} /><Bar dataKey="amount" fill="var(--app-pending)" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>
}
