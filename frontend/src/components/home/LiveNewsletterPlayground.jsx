import React, { useState } from 'react'
import { FileEdit, RotateCcw, Sparkles } from 'lucide-react'
import { BMS_LOGO_DATA_URL } from '../../assets/coverAssets'

const PRESETS = [
  {
    key: 'journal',
    label: 'Journal Publication',
    sectionHeader: 'International Journal Publications',
    badge: 'SCOPUS Q1',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    accentBorder: '#4338CA',
    author: 'Dr. Muneshwara M S',
    department: 'Dept. of CSE (Cluster 1)',
    title: 'AURA-Net: Deep Learning Framework for Print-and-Capture Resistant Image Watermarking',
    venue: 'IEEE Access, Vol. 14, 2026',
  },
  {
    key: 'patent',
    label: 'Granted Patent',
    sectionHeader: 'Patents Published / Granted',
    badge: 'PATENT GRANTED',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accentBorder: '#0F766E',
    author: 'Dr. Shivakumara T',
    department: 'Dept. of MCA (Cluster 5)',
    title: 'AI-Enabled Automatic Logistics Trolley',
    venue: 'Intellectual Property Office of India, Patent No. 518429',
  },
  {
    key: 'hackathon',
    label: 'Student Hackathon',
    sectionHeader: 'Student Achievements & Hackathons',
    badge: 'NATIONAL TOP 5',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    accentBorder: '#B45309',
    author: 'Team Byte',
    department: 'Dept. of ECE (Cluster 2)',
    title: 'Secured 5th Place Nationally in Wirewizard Hardware Sprint',
    venue: "Prometeo'26, IIT Jodhpur",
  },
  {
    key: 'workshop',
    label: 'Technical Workshop',
    sectionHeader: 'Workshops & Technical Seminars',
    badge: '180+ ATTENDEES',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    accentBorder: '#1B3B82',
    author: 'Dept. of AIML',
    department: 'Computing Cluster (Cluster 1)',
    title: 'Hands-on Workshop on Agentic AI & Retrieval Architectures',
    venue: 'BMSIT&M Innovation Auditorium',
  },
]

export default function LiveNewsletterPlayground() {
  const [selectedKey, setSelectedKey] = useState('journal')
  const [draft, setDraft] = useState(PRESETS[0])

  const selectPreset = (preset) => {
    setSelectedKey(preset.key)
    setDraft(preset)
  }

  const updateField = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  const resetCurrent = () => {
    const base = PRESETS.find((p) => p.key === selectedKey) || PRESETS[0]
    setDraft(base)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Interactive Form Inputs */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-[#D8E1EE] p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
              <FileEdit size={15} className="text-[#D4A037]" />
              <span>Try Live Submission Formatting</span>
            </div>
            <button
              type="button"
              onClick={resetCurrent}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B] hover:text-[#0B152B] cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset Sample</span>
            </button>
          </div>

          {/* Balanced 4-Column Segmented Category Switcher */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#F2F6FC] p-1 rounded-xl border border-[#DCE5F2]">
            {PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                  selectedKey === preset.key
                    ? 'bg-[#0B152B] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#0B152B] hover:bg-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor="pg-author" className="block text-[11px] font-semibold text-[#334155] mb-1">
                Lead Author / Presenter
              </label>
              <input
                id="pg-author"
                type="text"
                value={draft.author}
                onChange={(e) => updateField('author', e.target.value)}
                maxLength={80}
                className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0B152B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="pg-dept" className="block text-[11px] font-semibold text-[#334155] mb-1">
                Department / Cluster
              </label>
              <input
                id="pg-dept"
                type="text"
                value={draft.department}
                onChange={(e) => updateField('department', e.target.value)}
                maxLength={70}
                className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0B152B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pg-title" className="block text-[11px] font-semibold text-[#334155] mb-1">
                Paper / Milestone Title
              </label>
              <input
                id="pg-title"
                type="text"
                value={draft.title}
                onChange={(e) => updateField('title', e.target.value)}
                maxLength={140}
                className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0B152B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pg-venue" className="block text-[11px] font-semibold text-[#334155] mb-1">
                Journal, Organizer, or Recognition Venue
              </label>
              <input
                id="pg-venue"
                type="text"
                value={draft.venue}
                onChange={(e) => updateField('venue', e.target.value)}
                maxLength={110}
                className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0B152B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
            </div>
          </div>
        </div>

        <p className="text-[11px] text-[#64748B] flex items-center gap-1.5 pt-2 border-t border-[#E2E8F0]">
          <Sparkles size={13} className="text-[#D4A037] shrink-0" />
          <span>Edit any field above to watch CNMS auto-format the entry into print layout live.</span>
        </p>
      </div>

      {/* Right Live BMSIT&M Print Sheet on Obsidian Gallery Mat */}
      <div className="lg:col-span-6 bg-gradient-to-br from-[#0F1B33] to-[#16274C] rounded-2xl border border-[#243B6B] p-4 sm:p-6 flex items-center justify-center shadow-lg">
        <div className="w-full bg-white p-1.5 shadow-2xl rounded-sm">
          <div className="border border-[#111827] p-[2px]">
            <div className="border-[2px] border-[#111827] p-4 sm:p-5 min-h-[268px] flex flex-col justify-between bg-[#FFFEFA]">
              <div className="space-y-3.5">
                {/* Authentic Print Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-300">
                  <div className="flex items-center gap-2">
                    <img src={BMS_LOGO_DATA_URL} alt="BMS Crest" className="w-7 h-7 object-contain" />
                    <div className="font-sans leading-none">
                      <span className="text-[11px] font-extrabold text-[#C02026] block">BMS</span>
                      <span className="text-[7.5px] font-extrabold text-[#1B3B82] uppercase">
                        Institute of Technology &amp; Management
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#FAF8F3] border border-[#E6E1D6] text-[9px] font-bold text-[#0F1B33]">
                    Live A4 Preview
                  </span>
                </div>

                {/* Official Peach Momentum Section Strip */}
                <div
                  className="px-3 py-1 font-serif font-bold text-xs text-[#111827] border-l-4"
                  style={{ backgroundColor: '#F7D7BE', borderLeftColor: draft.accentBorder }}
                >
                  {draft.sectionHeader}
                </div>

                {/* Live Formatted Citation Bullet */}
                <div className="font-serif text-[13px] leading-relaxed text-[#1F2937] text-justify bg-white rounded p-3 border border-slate-200/80 shadow-2xs">
                  <p>
                    &bull; <strong>{draft.author || 'Faculty / Student Name'}</strong>
                    {draft.department ? ` (${draft.department})` : ''},{' '}
                    &ldquo;{draft.title || 'Activity or Publication Title'},&rdquo;{' '}
                    {draft.venue && <em>{draft.venue}</em>}.{' '}
                    <span className={`inline-block ml-1 px-1.5 py-0.5 border font-sans text-[8.5px] font-bold rounded-xs align-middle ${draft.badgeClass}`}>
                      {draft.badge}
                    </span>
                  </p>
                </div>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-200 flex items-center justify-between font-sans text-[9.5px] font-semibold text-slate-600">
                <span>Avalahalli, Yelahanka, Bengaluru &ndash; 560119</span>
                <span className="text-[#111827]">Print-Standardized Output</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
