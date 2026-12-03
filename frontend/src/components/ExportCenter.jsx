import React, { useState } from 'react'
import ExportOptions from './ExportOptions'

const EXPORT_TYPES = [
  { id: 'events', label: 'Events' },
  { id: 'newsletters', label: 'Newsletters' },
  { id: 'publications', label: 'Publications' },
  { id: 'patents', label: 'Patents' },
  { id: 'facultyAchievements', label: 'Achievements' },
  { id: 'nptelCourses', label: 'NPTEL Courses' },
]

export default function ExportCenter() {
  const [exportType, setExportType] = useState('events')
  const [loading, setLoading] = useState(false)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif font-semibold text-2xl text-[#0B152B]">Export Data</h2>
        <p className="text-sm text-[#475569] mt-1">
          Export your events, newsletters, and more in multiple formats
        </p>
      </div>

      <div className="flex gap-2">
        {EXPORT_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => setExportType(type.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${exportType === type.id
                ? 'bg-[#0B152B] text-white'
                : 'bg-white border border-[#DCE5F2] text-[#475569] hover:border-[#C9962C]/40'
              }`}
          >
            {type.label}
          </button>
        ))}
      </div>

      <ExportOptions exportType={exportType} onLoading={setLoading} loading={loading} />
    </div>
  )
}