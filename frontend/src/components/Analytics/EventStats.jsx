import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const TILES = [
  { key: 'total', label: 'Total', bg: 'bg-[#F2F6FC] border-[#DCE5F5]', text: 'text-[#0B152B]', label_text: 'text-[#475569]', icon: '📅' },
  { key: 'approved', label: 'Approved', bg: 'bg-[#ECFDF5] border-[#A7F3D0]', text: 'text-[#0F766E]', label_text: 'text-[#0F766E]', icon: '✅' },
  { key: 'pending', label: 'Pending', bg: 'bg-[#FFFBEB] border-[#FDE68A]', text: 'text-[#B45309]', label_text: 'text-[#B45309]', icon: '⏳' },
  { key: 'rejected', label: 'Rejected', bg: 'bg-[#FEF2F2] border-[#FECACA]', text: 'text-[#B91C1C]', label_text: 'text-[#B91C1C]', icon: '✕' },
]

export default function EventStats({ data = {} }) {
  const byTypeData = data.byType
    ? Object.entries(data.byType).map(([type, count]) => ({ type, count }))
    : []

  const total = data.total || 0
  const approvalRate = total > 0 ? Math.round(((data.approved || 0) / total) * 100) : 0

  return (
    <div className="bg-white border border-[#DCE5F2] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow">
      <div className="h-1.5 bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#0D9488]" />
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif font-semibold text-lg text-[#0B152B]">Events</h2>
          <span className="text-xs font-semibold text-[#1E3A8A] bg-[#EEF2FF] border border-[#C7D2FE] rounded-full px-2.5 py-0.5">
            {total} total
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {TILES.map((tile) => (
            <div
              key={tile.key}
              className={`${tile.bg} border rounded-xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs`}
            >
              <p className={`text-[10px] uppercase tracking-wide ${tile.label_text} font-bold mb-1 flex items-center gap-1`}>
                <span aria-hidden="true">{tile.icon}</span> {tile.label}
              </p>
              <p className={`text-xl font-serif font-semibold ${tile.text}`}>{data[tile.key] || 0}</p>
            </div>
          ))}
        </div>

        <div className="mb-6">
          <p className="text-[11px] uppercase tracking-[0.15em] text-[#64748B] font-bold mb-3">
            Events by Type
          </p>
          {byTypeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={byTypeData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="type"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  width={80}
                />
                <Tooltip
                  cursor={{ fill: '#F2F6FC' }}
                  contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #DCE5F2' }}
                />
                <Bar dataKey="count" fill="#1E3A8A" radius={[0, 5, 5, 0]} maxBarSize={22} animationDuration={600} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-24 flex items-center justify-center text-sm text-[#94A3B8] border border-dashed border-[#CBD5E1] rounded-xl bg-[#F8FAFD]">
              No event types recorded yet
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#64748B] font-bold">
              Approval Rate
            </p>
            <p className="text-xs font-bold text-[#0F766E]">{approvalRate}%</p>
          </div>
          <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] rounded-full transition-all duration-700 ease-out"
              style={{ width: `${approvalRate}%` }}
            />
          </div>
          <p className="text-xs text-[#64748B] mt-1.5">
            {total > 0 ? `${approvalRate}% of events approved` : 'No events yet'}
          </p>
        </div>
      </div>
    </div>
  )
}
