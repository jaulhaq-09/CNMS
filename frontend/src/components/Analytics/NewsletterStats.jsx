import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const TILES = [
  { key: 'published', label: 'Published', icon: '📰', format: (v) => v || 0 },
  { key: 'totalRecipients', label: 'Recipients', icon: '👥', format: (v) => (v || 0).toLocaleString() },
]

export default function NewsletterStats({ data = {} }) {
  const byMonth = data.byMonth || []

  return (
    <div className="bg-white border border-[#DCE5F2] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow">
      <div className="h-1.5 bg-gradient-to-r from-[#0B152B] via-[#D4A037] to-[#1E3A8A]" />
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif font-semibold text-lg text-[#0B152B]">Newsletters</h2>
          <span className="text-xs font-semibold text-[#8F6317] bg-[#FFFBF2] border border-[#F4DBA3] rounded-full px-2.5 py-0.5">
            {data.published || 0} published
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {TILES.map((tile) => (
            <div key={tile.key} className="bg-[#F2F6FC] border border-[#DCE5F5] rounded-xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs">
              <p className="text-[10px] uppercase tracking-wide text-[#475569] font-bold mb-1 flex items-center gap-1">
                <span aria-hidden="true">{tile.icon}</span> {tile.label}
              </p>
              <p className="text-xl font-serif font-semibold text-[#0B152B]">{tile.format(data[tile.key])}</p>
            </div>
          ))}
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs">
            <p className="text-[10px] uppercase tracking-wide text-[#B45309] font-bold mb-1 flex items-center gap-1">
              <span aria-hidden="true">📬</span> Avg Open Rate
            </p>
            <p className="text-xl font-serif font-semibold text-[#B45309]">{data.avgOpenRate || 0}%</p>
          </div>
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs">
            <p className="text-[10px] uppercase tracking-wide text-[#0F766E] font-bold mb-1 flex items-center gap-1">
              <span aria-hidden="true">🖱️</span> Avg Click Rate
            </p>
            <p className="text-xl font-serif font-semibold text-[#0F766E]">{data.avgClickRate || 0}%</p>
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] text-[#64748B] font-bold mb-3">
            Performance by Month
          </p>
          {byMonth.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #DCE5F2' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="sent" stroke="#1E3A8A" strokeWidth={2.2} dot={false} name="Sent" animationDuration={600} />
                <Line type="monotone" dataKey="opened" stroke="#D97706" strokeWidth={2.2} dot={false} name="Opened" animationDuration={600} />
                <Line type="monotone" dataKey="clicked" stroke="#0D9488" strokeWidth={2.2} dot={false} name="Clicked" animationDuration={600} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-24 flex items-center justify-center text-sm text-[#94A3B8] border border-dashed border-[#CBD5E1] rounded-xl bg-[#F8FAFD]">
              No published newsletters in this period
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
