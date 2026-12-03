import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

export default function UserActivityChart({ data = [] }) {
  const totalActivities = data.reduce(
    (sum, d) => sum + (d.events || 0) + (d.newsletters || 0) + (d.templates || 0),
    0
  )
  const totalActiveUsers = data.reduce((sum, d) => sum + (d.users || 0), 0)
  const hasActivity = totalActivities > 0 || totalActiveUsers > 0

  return (
    <div className="bg-white border border-[#DCE5F2] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow">
      <div className="h-1.5 bg-gradient-to-r from-[#4F46E5] via-[#1E3A8A] to-[#D4A037]" />
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif font-semibold text-lg text-[#0B152B]">Activity Overview</h2>
        </div>

        {data.length > 0 && hasActivity ? (
          <>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: '#F2F6FC' }}
                  contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #DCE5F2' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="events" fill="#1E3A8A" name="Events" radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={600} />
                <Bar dataKey="newsletters" fill="#D4A037" name="Newsletters" radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={600} />
                <Bar dataKey="templates" fill="#64748B" name="Templates" radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={600} />
                <Bar dataKey="users" fill="#0D9488" name="Active Users" radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={600} />
              </BarChart>
            </ResponsiveContainer>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-[#F2F6FC] border border-[#DCE5F5] rounded-xl p-3 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs">
                <p className="text-[10px] uppercase tracking-wide text-[#475569] font-bold mb-1">
                  Total Activities
                </p>
                <p className="text-xl font-serif font-semibold text-[#0B152B]">{totalActivities}</p>
              </div>
              <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs">
                <p className="text-[10px] uppercase tracking-wide text-[#0F766E] font-bold mb-1">
                  Active Users
                </p>
                <p className="text-xl font-serif font-semibold text-[#0F766E]">{totalActiveUsers}</p>
              </div>
            </div>
          </>
        ) : (
          <div className="h-32 flex flex-col items-center justify-center text-sm text-[#94A3B8] border border-dashed border-[#CBD5E1] rounded-xl bg-[#F8FAFD]">
            <span className="text-2xl mb-2">📊</span>
            No activity recorded in this period
          </div>
        )}
      </div>
    </div>
  )
}
