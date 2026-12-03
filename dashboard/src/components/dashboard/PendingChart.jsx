import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.jsx'

function PendingChart({ items = [] }) {
  const grouped = items.reduce((counts, item) => {
    const type = item?.proposal?.type || item?.proposal?.action || 'Pending action'
    counts[type] = (counts[type] || 0) + 1
    return counts
  }, {})
  const data = Object.entries(grouped).map(([name, count]) => ({ name: name.replaceAll('_', ' '), count }))

  return (
    <Card>
      <CardHeader><CardTitle>Pending actions</CardTitle><p className="text-xs text-muted">Open confirmations waiting for an owner decision.</p></CardHeader>
      <CardContent>
        {!data.length ? (
          <div className="grid h-61.25 place-items-center rounded-md border border-dashed border-line bg-[#faf9f5] text-sm text-muted">No pending confirmations.</div>
        ) : (
          <div className="h-61.25 w-full" role="img" aria-label="Bar chart of pending action types">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 5 }}>
                <CartesianGrid stroke="#e8e4da" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#647084', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#647084', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#f5f3ed' }} />
                <Bar dataKey="count" fill="#1e3a8a" radius={[5, 5, 0, 0]} maxBarSize={54} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default PendingChart
