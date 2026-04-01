'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

interface Props {
  data: { date: string; count: number }[]
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function LoadsPerDay({ data }: Props) {
  if (!data.length) {
    return <p className="text-muted text-sm text-center py-8">No data yet.</p>
  }

  const formatted = data.map(d => ({ ...d, label: formatDate(d.date) }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={formatted} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{ borderRadius: 10, border: '1px solid #E8E8E8', fontSize: 13 }}
          cursor={{ fill: '#E07B3915' }}
          formatter={(value) => [value, 'Loads']}
        />
        <Bar dataKey="count" fill="#E07B39" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
