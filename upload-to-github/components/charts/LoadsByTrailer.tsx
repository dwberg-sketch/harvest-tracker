'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

interface Props {
  data: { trailer_number: string; count: number }[]
}

export default function LoadsByTrailer({ data }: Props) {
  if (!data.length) {
    return <p className="text-muted text-sm text-center py-8">No data yet.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 52)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="trailer_number" tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} width={60} />
        <Tooltip
          contentStyle={{ borderRadius: 10, border: '1px solid #E8E8E8', fontSize: 13 }}
          cursor={{ fill: '#E07B3915' }}
          formatter={(value) => [value, 'Loads']}
        />
        <Bar dataKey="count" fill="#E07B39" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
