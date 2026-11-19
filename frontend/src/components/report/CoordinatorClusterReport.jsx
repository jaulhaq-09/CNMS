import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import {
  FileText,
  CheckCircle,
  Clock,
  Send,
  Eye,
  Calendar,
  User,
  Building,
  CheckSquare,
  Square,
  AlertCircle,
  Printer,
  ChevronDown,
  ChevronUp,
  LayoutTemplate,
  ListFilter,
  ExternalLink,
} from 'lucide-react'
import reportService from '../../services/reportService'
import collegeLogo from '../../assets/college-logo.jpg'
import { DraftRestoredBanner } from '../../hooks/useFormDraft'

const photoSrc = (url) => {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
  return `${base}${url}`
}

// 10 Standard Momentum Categories derived from BMSIT Monthly Newsletter
const MOMENTUM_SECTIONS = [
  {
    key: 'MOU',
    title: 'Memorandum of Understanding',
    matches: (it) => it.category === 'MOU',
  },
  {
    key: 'EVENTS_CONDUCTED',
    title: 'Events Conducted',
    matches: (it) =>
      it.type === 'EVENT' &&
      (it.category === 'EVENTS_CONDUCTED' ||
        !it.category ||
        it.category === 'Event' ||
        it.category === 'OTHER' ||
        it.category === 'HEC_EVENT'),
  },
  {
    key: 'RESOURCE_PERSON',
    title: 'Faculty as Resource Person',
    matches: (it) => it.category === 'RESOURCE_PERSON',
  },
  {
    key: 'FACULTY_ACHIEVEMENTS',
    title: 'Faculty Achievements & Grants',
    matches: (it) =>
      it.type === 'ACHIEVEMENT' ||
      it.category === 'FACULTY_AWARD' ||
      it.category === 'GRANT' ||
      it.category === 'AWARD',
  },
  {
    key: 'STUDENT_ACHIEVEMENT',
    title: 'Student Achievements',
    matches: (it) => it.category === 'STUDENT_ACHIEVEMENT',
  },
  {
    key: 'WORKSHOP_ORGANIZED',
    title: 'Students Workshops Conducted / Events Organized',
    matches: (it) =>
      it.category === 'WORKSHOP_ORGANIZED' ||
      it.category === 'PROFESSIONAL_ACTIVITY' ||
      it.category === 'INDUSTRIAL_VISIT',
  },
  {
    key: 'ALUMNI_INTERACTION',
    title: 'Alumni Interaction',
    matches: (it) => it.category === 'ALUMNI_INTERACTION',
  },
  {
    key: 'FDP_ORGANIZED',
    title: 'Faculty FDP Organized',
    matches: (it) => it.category === 'FDP_ORGANIZED',
  },
  {
    key: 'PUBLICATIONS',
    title: 'International Journal / Conference / Book Publications',
    matches: (it) => it.type === 'PUBLICATION' || it.category === 'PUBLICATION',
  },
  {
    key: 'PATENTS',
    title: 'Patents Published / Granted',
    matches: (it) => it.type === 'PATENT' || it.category === 'PATENT',
  },
  {
    key: 'SPORTS_NCC',
    title: 'Sports and NCC Events',
    matches: (it) =>
      it.category === 'SPORTS_NCC' ||
      it.category === 'SPORTS' ||
      it.category === 'NCC' ||
      it.category === 'NSS',
  },
  {
    key: 'OTHER_ACTIVITIES',
    title: 'Other Departmental & Club Activities',
    matches: (it) =>
      it.type === 'NPTEL' ||
      it.category === 'CLUB_ACTIVITY' ||
      it.category === 'BICEP_ACTIVITY' ||
      it.category === 'PLACEMENT_ACTIVITY' ||
      it.category === 'COLLABORATIVE_RESEARCH',
  },
]

function groupActivitiesByMomentum(items) {
  const grouped = {}
  MOMENTUM_SECTIONS.forEach((sec) => {
    grouped[sec.key] = { title: sec.title, items: [] }
  })

  items.forEach((item) => {
    let matchedKey = null
    for (const sec of MOMENTUM_SECTIONS) {
      if (sec.matches(item)) {
        matchedKey = sec.key
        break
      }
    }
    if (!matchedKey) matchedKey = 'OTHER_ACTIVITIES'
    grouped[matchedKey].items.push(item)
  })

  return MOMENTUM_SECTIONS.map((sec) => ({
    key: sec.key,
    title: sec.title,
    items: grouped[sec.key].items,
  })).filter((sec) => sec.items.length > 0)
}

export default function CoordinatorClusterReport() {
  const currentUser = useSelector((state) => state.auth?.user)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(false)
  const [forwarding, setForwarding] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [coordinatorComments, setCoordinatorComments] = useState('')
  const [reportName, setReportName] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState('formatted') // 'formatted' | 'curate'
  const [previousReports, setPreviousReports] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [draftRestored, setDraftRestored] = useState(false)

  const userClusters = currentUser?.clusters || []
  const [selectedCluster, setSelectedCluster] = useState(userClusters[0] || '')

  const draftKey = `cnms_draft_coord_report_${currentUser?._id || 'anon'}_${selectedCluster || 'default'}`

  useEffect(() => {
    loadApprovedActivities()
    loadReportsHistory()
  }, [selectedCluster])

  const loadApprovedActivities = async () => {
    setLoading(true)
    try {
      const res = await reportService.getApprovedActivities({
        cluster: selectedCluster || undefined,
      })

      let savedDraft = null
      try {
        const raw = localStorage.getItem(draftKey)
        if (raw) savedDraft = JSON.parse(raw)
      } catch (e) {
        // ignore
      }

      const items = (res.data || []).map((it) => {
        const wasSaved = savedDraft?.items?.[it.id]
        return {
          ...it,
          included: wasSaved !== undefined ? wasSaved.included : true,
          coordinatorRemarks: wasSaved?.coordinatorRemarks || '',
        }
      })

      setActivities(items)
      const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      setReportName(
        savedDraft?.reportName || `Cluster Report - ${selectedCluster || 'Default'} (${currentMonth})`
      )
      if (savedDraft?.coordinatorComments) {
        setCoordinatorComments(savedDraft.coordinatorComments)
      }

      if (savedDraft && Object.keys(savedDraft.items || {}).length > 0) {
        setDraftRestored(true)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load approved activities')
    } finally {
      setLoading(false)
    }
  }

  // Auto-save coordinator in-progress curation state
  useEffect(() => {
    if (activities.length === 0) return
    const timer = setTimeout(() => {
      try {
        const draftObj = {
          reportName,
          coordinatorComments,
          items: activities.reduce((acc, it) => {
            acc[it.id] = { included: it.included, coordinatorRemarks: it.coordinatorRemarks }
            return acc
          }, {}),
        }
        localStorage.setItem(draftKey, JSON.stringify(draftObj))
      } catch (err) {
        console.warn('Failed to save coordinator report draft:', err)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [activities, coordinatorComments, reportName, draftKey])

  const clearCoordDraft = () => {
    try {
      localStorage.removeItem(draftKey)
      setDraftRestored(false)
      loadApprovedActivities()
      toast.success('Draft cleared. Form reset to fresh approved activities.')
    } catch (e) {
      // ignore
    }
  }

  const loadReportsHistory = async () => {
    try {
      const res = await reportService.getAll(1, 20)
      const clusterReports = (res.data || []).filter(
        (r) => r.type === 'CLUSTER_REPORT' || r.status === 'SUBMITTED_TO_ADMIN' || r.status === 'CONSOLIDATED'
      )
      setPreviousReports(clusterReports)
    } catch (err) {
      // non-fatal
    }
  }

  const toggleInclude = (id) => {
    setActivities((prev) =>
      prev.map((it) => (it.id === id ? { ...it, included: !it.included } : it))
    )
  }

  const updateRemarks = (id, remarks) => {
    setActivities((prev) =>
      prev.map((it) => (it.id === id ? { ...it, coordinatorRemarks: remarks } : it))
    )
  }

  const toggleAll = (select) => {
    setActivities((prev) => prev.map((it) => ({ ...it, included: select })))
  }

  const includedActivities = activities.filter((it) => it.included)
  const includedCount = includedActivities.length
  const momentumGroups = groupActivitiesByMomentum(includedActivities)

  const handleForwardReport = async (e) => {
    e.preventDefault()
    if (includedCount === 0) {
      toast.error('Please select at least one activity to include in the report.')
      return
    }

    setForwarding(true)
    try {
      await reportService.forwardClusterReport({
        name: reportName,
        cluster: selectedCluster || currentUser?.clusters?.[0] || 'Cluster',
        department: currentUser?.department?._id || currentUser?.department,
        curatedItems: activities.filter((it) => it.included),
        coordinatorComments,
      })
      toast.success('Cluster report forwarded to Admin successfully!')
      setShowConfirmModal(false)
      setCoordinatorComments('')
      try {
        localStorage.removeItem(draftKey)
        setDraftRestored(false)
      } catch (e) {
        // ignore
      }
      loadReportsHistory()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to forward report to Admin')
    } finally {
      setForwarding(false)
    }
  }

  const filteredActivities = activities.filter((it) => {
    if (categoryFilter === 'ALL') return true
    return it.type === categoryFilter || it.category === categoryFilter
  })

  return (
    <div className="space-y-6">
      {draftRestored && (
        <DraftRestoredBanner
          onClear={clearCoordDraft}
          message="Your in-progress activity selections and coordinator notes were automatically restored from your previous session."
        />
      )}

      {/* Cluster report header and controls */}
      <div className="bg-white border border-[#E4E7EC] rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#EAECF0] pb-5">
          <div className="flex items-center gap-4">
            <img
              src={collegeLogo}
              alt="BMSIT Logo"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-[#C9962C]/30"
            />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8F6317]">
                Coordinator workspace
              </div>
              <h2 className="text-xl font-semibold text-[#1B2340] mt-0.5">
                Cluster Faculty Activity Report
              </h2>
              <p className="text-sm text-[#667085] mt-1">
                Department: {currentUser?.department?.name || 'Department'} · Coordinator:{' '}
                {currentUser?.firstName} {currentUser?.lastName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {userClusters.length > 1 && (
              <label className="flex items-center gap-2 text-xs text-[#667085] font-medium">
                <span>Cluster</span>
                <select
                  value={selectedCluster}
                  onChange={(e) => setSelectedCluster(e.target.value)}
                  className="border border-[#D0D5DD] rounded-lg px-3 py-2 text-sm bg-white font-medium text-[#1B2340] focus:outline-none focus:ring-2 focus:ring-[#C9962C]/40"
                >
                  {userClusters.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {userClusters.length === 1 && (
              <span className="rounded-lg bg-[#FBF3E7] px-3 py-2 text-sm font-semibold text-[#8F6317]">
                {userClusters[0]}
              </span>
            )}
            {userClusters.length === 0 && (
              <span className="rounded-lg bg-[#F2F4F7] px-3 py-2 text-sm text-[#667085]">
                No cluster assigned
              </span>
            )}

            {/* View Mode Toggle: Formatted vs Curate */}
            <div className="flex items-center bg-[#F2F4F7] p-1 rounded-lg border border-[#E4E7EC]">
              <button
                type="button"
                onClick={() => setViewMode('formatted')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  viewMode === 'formatted'
                    ? 'bg-white text-[#1B2340] shadow-sm'
                    : 'text-[#667085] hover:text-[#1B2340]'
                }`}
              >
                <LayoutTemplate size={13} /> Formatted Report
              </button>
              <button
                type="button"
                onClick={() => setViewMode('curate')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  viewMode === 'curate'
                    ? 'bg-white text-[#1B2340] shadow-sm'
                    : 'text-[#667085] hover:text-[#1B2340]'
                }`}
              >
                <ListFilter size={13} /> Curate & Filter
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="text-xs font-semibold px-3 py-2 rounded-lg border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] transition-colors"
            >
              {showHistory ? 'Hide Submissions' : `Forwarded (${previousReports.length})`}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs font-semibold px-3 py-2 rounded-lg border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] transition-colors flex items-center gap-1.5"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-sm text-[#667085]">
              Approved cluster activities: <strong className="text-[#1B2340]">{activities.length}</strong>
            </span>
            <span className="text-sm text-[#667085]">
              Included in formatted report: <strong className="text-[#8F6317]">{includedCount}</strong>
            </span>
          </div>

          <button
            type="button"
            disabled={includedCount === 0}
            onClick={() => setShowConfirmModal(true)}
            className="flex items-center justify-center gap-2 bg-[#1B2340] hover:bg-[#29345A] disabled:opacity-50 text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C9962C] focus:ring-offset-2"
          >
            <Send size={14} /> Forward Formatted Report to Admin ({includedCount})
          </button>
        </div>
      </div>

      {/* Previously Forwarded Reports History */}
      {showHistory && (
        <div className="bg-[#FFFBF2] border border-[#F4DBA3] rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#1B2340]">Your forwarded cluster reports</h2>
          {previousReports.length === 0 ? (
            <p className="text-xs text-gray-500">No reports have been forwarded yet.</p>
          ) : (
            <div className="divide-y divide-gray-200">
              {previousReports.map((r) => (
                <div key={r._id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#1B2340]">{r.name}</div>
                    <div className="text-xs text-[#667085]">
                      Cluster: {r.cluster || 'General'} · Forwarded:{' '}
                      {new Date(r.forwardedAt || r.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-1 rounded-full ${
                        r.status === 'CONSOLIDATED'
                          ? 'bg-[#ECFDF3] text-[#067647]'
                          : 'bg-[#FBF3E7] text-[#8F6317]'
                      }`}
                    >
                      {r.status === 'CONSOLIDATED' ? 'Consolidated by Admin' : 'Submitted to Admin'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MAIN VIEW: Formatted BMSIT Report View */}
      {viewMode === 'formatted' && (
        <div className="mx-auto w-full max-w-[210mm] bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-10 shadow-sm space-y-8">
          {/* Institution Header matching reference PDF */}
          <div className="border-b-2 border-[#1B2340] pb-6 text-center space-y-2">
            <div className="flex justify-center items-center gap-3">
              <img src={collegeLogo} alt="Logo" className="w-14 h-14 object-contain" />
              <div className="text-left">
                <h1 className="text-2xl sm:text-3xl font-serif font-black tracking-tight text-[#C02626]">
                  BMS
                </h1>
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1E3A8A]">
                  INSTITUTE OF TECHNOLOGY AND MANAGEMENT
                </h2>
              </div>
            </div>
            <p className="text-xs text-[#475467] font-medium">
              Avalahalli, Doddaballapur Main Road, Bengaluru – 560119
            </p>
            <div className="inline-block mt-2 px-4 py-1 rounded-full bg-[#1B2340] text-white text-xs font-semibold tracking-wider uppercase">
              Monthly Cluster Activity Report · {selectedCluster || 'Cluster'} ({new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#667085]">Loading formatted report…</div>
          ) : momentumGroups.length === 0 ? (
            <div className="border border-dashed border-[#D0D5DD] rounded-xl p-10 text-center text-sm text-[#667085]">
              No activities currently approved for this cluster. When faculty activities are approved in the Approvals tab, they will automatically format here into the BMSIT report.
            </div>
          ) : (
            <div className="space-y-8">
              {momentumGroups.map((group) => (
                <section key={group.key} className="space-y-4">
                  {/* Peach / Gold Section Header matching sample report */}
                  <div className="bg-[#FCE8D5] text-[#9A4B13] font-bold text-sm sm:text-base px-3 py-1.5 rounded-sm uppercase tracking-wide border-l-4 border-[#C9962C]">
                    {group.title}
                  </div>

                  {/* Bulleted Activities */}
                  <div className="space-y-5 pl-2 sm:pl-4">
                    {group.items.map((item) => (
                      <div key={item.id} className="text-xs sm:text-sm text-[#1B2340] leading-relaxed">
                        <div className="flex items-start gap-2.5">
                          <span className="text-[#9A4B13] font-bold text-base leading-none mt-0.5">•</span>
                          <div className="flex-1 space-y-2">
                            {/* Formatted Content by Type */}
                            {item.type === 'PUBLICATION' ? (
                              <p>
                                <strong>{Array.isArray(item.authors) ? item.authors.join(', ') : item.facultyName}</strong>. &ldquo;{item.title}&rdquo; <em>{item.journalOrConference || item.description}</em>
                                {item.doi && item.doi !== 'N/A' && `, DOI: ${item.doi}`}.
                                {Array.isArray(item.indexing) && item.indexing.length > 0 && (
                                  <span className="ml-2 inline-block px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] font-bold">
                                    {item.indexing.join(', ')}
                                  </span>
                                )}
                              </p>
                            ) : item.type === 'PATENT' ? (
                              <p>
                                <strong>{item.facultyName}</strong>{item.inventors?.length ? `, Inventors: ${item.inventors.join(', ')}` : ''}. &ldquo;{item.title}&rdquo; &mdash; {item.description}
                                {item.grantDate ? ` (Granted on ${new Date(item.grantDate).toLocaleDateString()})` : item.filingDate ? ` (Filed on ${new Date(item.filingDate).toLocaleDateString()})` : ''}.
                              </p>
                            ) : (
                              <p>
                                <strong>{item.title}</strong>
                                {item.date && ` on ${new Date(item.date).toLocaleDateString()}`}. {item.description}
                                {item.facultyName && (
                                  <span className="text-gray-500 font-medium"> ({item.facultyName}{item.cluster ? `, ${item.cluster}` : ''}{item.section ? ` - ${item.section}` : ''})</span>
                                )}
                              </p>
                            )}

                            {/* Coordinator Remarks note */}
                            {item.coordinatorRemarks && (
                              <div className="text-[11px] font-semibold text-[#8F6317] bg-[#FBF3E7] px-2.5 py-1 rounded-md inline-block">
                                Coordinator Note: {item.coordinatorRemarks}
                              </div>
                            )}

                            {/* Photo Gallery Grid matching reference PDF */}
                            {Array.isArray(item.photos) && item.photos.length > 0 && (
                              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-w-3xl">
                                {item.photos.map((photo, pIdx) => {
                                  const src = photoSrc(photo.url || photo)
                                  return (
                                    <a
                                      key={pIdx}
                                      href={src}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="group block relative overflow-hidden rounded-lg border border-[#E4E7EC] bg-gray-50 shadow-sm"
                                    >
                                      <img
                                        src={src}
                                        alt={photo.caption || `Photo ${pIdx + 1}`}
                                        className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-200"
                                      />
                                      {photo.caption && (
                                        <span className="block p-1.5 text-[11px] text-gray-700 bg-white/95 truncate">
                                          {photo.caption}
                                        </span>
                                      )}
                                    </a>
                                  )
                                })}
                              </div>
                            )}

                            {item.certificateUrl && (
                              <div>
                                <a
                                  href={item.certificateUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F6317] hover:underline"
                                >
                                  <Eye size={12} /> View Certificate / Attached Paper
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Bottom Action Footer */}
          <div className="border-t border-[#EAECF0] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[#667085]">
              Viewing verified cluster report ready for institutional consolidation.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setViewMode('curate')}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D0D5DD] text-[#344054] hover:bg-gray-50"
              >
                Edit / Exclude Items
              </button>
              <button
                type="button"
                disabled={includedCount === 0}
                onClick={() => setShowConfirmModal(true)}
                className="flex items-center gap-2 bg-[#1B2340] hover:bg-[#29345A] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm"
              >
                <Send size={13} /> Forward Formatted Report to Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CURATE & FILTER LIST VIEW */}
      {viewMode === 'curate' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white border border-[#E4E7EC] p-3 rounded-xl">
            <div className="flex gap-2 overflow-x-auto">
              {['ALL', 'EVENT', 'PUBLICATION', 'PATENT', 'ACHIEVEMENT', 'NPTEL'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#1B2340] text-white'
                      : 'text-[#667085] hover:bg-gray-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toggleAll(true)}
                className="text-xs text-[#8F6317] hover:underline font-semibold"
              >
                Select All
              </button>
              <span className="text-gray-300">·</span>
              <button
                type="button"
                onClick={() => toggleAll(false)}
                className="text-xs text-[#667085] hover:underline font-semibold"
              >
                Deselect All
              </button>
            </div>
          </div>

          {loading ? (
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-8 text-center text-sm text-[#667085]">
              Loading approved activities…
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="bg-white border border-dashed border-[#D0D5DD] rounded-xl p-8 sm:p-10 text-center text-[#667085]">
              No activities found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredActivities.map((item) => (
                <div
                  key={item.id}
                  className={`bg-white border rounded-xl p-4 transition-all ${
                    item.included
                      ? 'border-[#E4E7EC] shadow-sm hover:border-[#C9962C]/60'
                      : 'border-[#E4E7EC] opacity-60 bg-[#F9FAFB]'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleInclude(item.id)}
                        className="mt-1 text-[#98A2B3] hover:text-[#8F6317] transition-colors cursor-pointer"
                        title={item.included ? 'Click to exclude' : 'Click to include'}
                      >
                        {item.included ? (
                          <CheckSquare size={20} className="text-[#8F6317]" />
                        ) : (
                          <Square size={20} />
                        )}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#FBF3E7] text-[#8F6317]">
                            {item.type}
                          </span>
                          <span className="text-xs text-[#667085]">
                            {new Date(item.date).toLocaleDateString()}
                          </span>
                        </div>

                        <h3 className="text-sm font-semibold text-[#1B2340] mt-1">{item.title}</h3>

                        <div className="text-xs text-[#667085] mt-1 flex flex-wrap items-center gap-3">
                          <span className="flex items-center gap-1">
                            <User size={12} className="text-[#98A2B3]" />
                            {item.facultyName} ({item.facultyEmail})
                          </span>
                          {item.cluster && (
                            <span className="flex items-center gap-1 text-[#667085]">
                              Cluster: {item.cluster}
                            </span>
                          )}
                        </div>

                        {item.description && (
                          <p className="text-xs text-[#667085] mt-2 line-clamp-2">
                            {item.description}
                          </p>
                        )}

                        {item.certificateUrl && (
                          <div className="mt-2">
                            <a
                              href={item.certificateUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-[#8F6317] hover:underline font-semibold inline-flex items-center gap-1"
                            >
                              <Eye size={12} /> View Certificate
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 w-full shrink-0 md:mt-0 md:w-64">
                      <label htmlFor={`coord-note-${item.id}`} className="block text-[11px] font-medium text-[#475467] mb-1">
                        Coordinator Notes / Edits:
                      </label>
                      <input
                        id={`coord-note-${item.id}`}
                        type="text"
                        value={item.coordinatorRemarks || ''}
                        onChange={(e) => updateRemarks(item.id, e.target.value)}
                        placeholder="e.g. Highlight in cluster spotlight..."
                        className="w-full border border-[#D0D5DD] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9962C]/40"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal to Forward to Admin */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="forward-cluster-report-title"
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 id="forward-cluster-report-title" className="text-lg font-semibold text-[#1B2340]">
                Forward cluster report to Admin
              </h2>
              <p className="text-sm text-[#667085] mt-1">
                You are about to submit your formatted cluster report with{' '}
                <strong className="text-[#1B2340]">{includedCount} verified activities</strong> to the
                central Admin for final institutional consolidation.
              </p>
            </div>

            <form onSubmit={handleForwardReport} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#344054] mb-1.5">
                  Report Title
                </label>
                <input
                  type="text"
                  required
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                  className="w-full border border-[#D0D5DD] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9962C]/40"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#344054] mb-1.5">
                  Coordinator Remarks / Summary for Admin
                </label>
                <textarea
                  rows={3}
                  value={coordinatorComments}
                  onChange={(e) => setCoordinatorComments(e.target.value)}
                  placeholder="e.g. All cluster faculty submissions have been verified and approved. Ready for monthly newsletter."
                  className="w-full border border-[#D0D5DD] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C9962C]/40"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-[#475467] hover:bg-[#F2F4F7] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forwarding}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1B2340] hover:bg-[#29345A] rounded-lg transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#C9962C] focus:ring-offset-2"
                >
                  {forwarding ? 'Submitting…' : 'Confirm & Forward to Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
