import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  FileText,
  CheckCircle,
  Clock,
  Layers,
  Eye,
  CheckSquare,
  Square,
  Download,
  Printer,
  Calendar,
  User,
  Building,
  Award,
  X,
  Sparkles,
  LayoutTemplate,
  BookOpen,
} from 'lucide-react'
import reportService from '../../services/reportService'
import newsletterService from '../../services/newsletterService'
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

// Component that renders the BMSIT Formatted Document
function FormattedBmsitReportDocument({ title, subtitle, items = [], clusters = [] }) {
  const momentumGroups = useMemo(() => groupActivitiesByMomentum(items), [items])

  return (
    <div className="mx-auto w-full max-w-[210mm] bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-10 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none">
      {/* Institution Header matching reference PDF Page 1 & 3 */}
      <div className="border-b-2 border-[#1B2340] pb-6 text-center space-y-2">
        <div className="flex justify-center items-center gap-3">
          <img src={collegeLogo} alt="BMSIT Logo" className="w-16 h-16 object-contain" />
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
          An Autonomous Institute Under VTU, Accredited by NBA and NAAC · Avalahalli, Doddaballapur Main Road, Bengaluru – 560119
        </p>
        <div className="inline-block mt-2 px-4 py-1.5 rounded-full bg-[#1B2340] text-white text-xs font-semibold tracking-wider uppercase">
          {title}
        </div>
        {subtitle && <p className="text-xs text-[#667085] mt-1">{subtitle}</p>}
      </div>

      {/* Table of Contents / Summary Bar matching Page 2 */}
      <div className="bg-[#F8F9FA] border border-[#E4E7EC] rounded-xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1B2340] flex items-center gap-1.5">
            <BookOpen size={14} className="text-[#C9962C]" /> Report Contents ({items.length} Total Curated Activities)
          </span>
          {clusters.length > 0 && (
            <span className="text-xs text-[#667085]">
              Clusters included: <strong>{clusters.join(', ')}</strong>
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-3 text-xs">
          {momentumGroups.map((g, idx) => (
            <div key={g.key} className="flex items-center justify-between px-2 py-1 bg-white rounded border border-gray-100">
              <span className="text-[#1B2340] truncate">
                {idx + 1}. {g.title}
              </span>
              <span className="font-bold text-[#8F6317] bg-[#FBF3E7] px-1.5 py-0.5 rounded text-[11px]">
                {g.items.length}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Momentum Sections */}
      {momentumGroups.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#667085]">
          No activities found in this report.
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
                {group.items.map((item, idx) => (
                  <div key={item.id || idx} className="text-xs sm:text-sm text-[#1B2340] leading-relaxed">
                    <div className="flex items-start gap-2.5">
                      <span className="text-[#9A4B13] font-bold text-base leading-none mt-0.5">•</span>
                      <div className="flex-1 space-y-2">
                        {item.type === 'PUBLICATION' ? (
                          <p>
                            <strong>{Array.isArray(item.authors) ? item.authors.join(', ') : item.facultyName}</strong>. &ldquo;{item.title}&rdquo; <em>{item.journalOrConference || item.description}</em>
                            {item.doi && item.doi !== 'N/A' && `, DOI: ${item.doi}`}.
                            {Array.isArray(item.indexing) && item.indexing.length > 0 && (
                              <span className="ml-2 inline-block px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] font-bold">
                                {item.indexing.join(', ')}
                              </span>
                            )}
                            {item.cluster && (
                              <span className="ml-2 inline-block text-[11px] text-gray-500 font-medium">
                                [{item.departmentName || ''} {item.cluster}]
                              </span>
                            )}
                          </p>
                        ) : item.type === 'PATENT' ? (
                          <p>
                            <strong>{item.facultyName}</strong>{item.inventors?.length ? `, Inventors: ${item.inventors.join(', ')}` : ''}. &ldquo;{item.title}&rdquo; &mdash; {item.description}
                            {item.grantDate ? ` (Granted on ${new Date(item.grantDate).toLocaleDateString()})` : item.filingDate ? ` (Filed on ${new Date(item.filingDate).toLocaleDateString()})` : ''}.
                            {item.cluster && (
                              <span className="ml-2 inline-block text-[11px] text-gray-500 font-medium">
                                [{item.departmentName || ''} {item.cluster}]
                              </span>
                            )}
                          </p>
                        ) : (
                          <p>
                            <strong>{item.title}</strong>
                            {item.date && ` on ${new Date(item.date).toLocaleDateString()}`}. {item.description}
                            {(item.facultyName || item.cluster) && (
                              <span className="text-gray-500 font-medium">
                                {' '}({item.facultyName || 'Faculty'}{item.cluster ? `, ${item.cluster}` : ''}{item.section ? ` - ${item.section}` : ''})
                              </span>
                            )}
                          </p>
                        )}

                        {/* Coordinator Remarks note if present */}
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
                              <Eye size={12} /> View Attached Certificate / Paper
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
    </div>
  )
}

export default function AdminConsolidationCenter() {
  const navigate = useNavigate()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [consolidating, setConsolidating] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [previewReport, setPreviewReport] = useState(null)
  const [masterPreviewOpen, setMasterPreviewOpen] = useState(false)
  const [masterName, setMasterName] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [lastMasterReport, setLastMasterReport] = useState(null)
  const [draftRestored, setDraftRestored] = useState(false)
  const [creatingNewsletterFor, setCreatingNewsletterFor] = useState(null)

  const draftKey = 'cnms_draft_admin_consolidation'

  useEffect(() => {
    loadReports()
  }, [])

  const loadReports = async () => {
    setLoading(true)
    try {
      const res = await reportService.getCoordinatorReports()
      const data = res.data || []
      setReports(data)

      try {
        const raw = localStorage.getItem(draftKey)
        if (raw) {
          const draft = JSON.parse(raw)
          if (Array.isArray(draft.selectedIds) && draft.selectedIds.length > 0) {
            setSelectedIds(draft.selectedIds)
            setDraftRestored(true)
          }
          if (draft.masterName) setMasterName(draft.masterName)
          if (draft.adminNotes) setAdminNotes(draft.adminNotes)
        } else {
          const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
          setMasterName(`Final Institutional Newsletter Report - ${currentMonth}`)
        }
      } catch (e) {
        // ignore
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load coordinator reports')
    } finally {
      setLoading(false)
    }
  }

  // Auto-save Admin selection
  useEffect(() => {
    if (selectedIds.length === 0 && !adminNotes) return
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ selectedIds, masterName, adminNotes }))
      } catch (err) {
        // ignore
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [selectedIds, masterName, adminNotes])

  const clearAdminDraft = () => {
    try {
      localStorage.removeItem(draftKey)
      setSelectedIds([])
      setAdminNotes('')
      setDraftRestored(false)
      toast.success('Consolidation selections reset.')
    } catch (e) {
      // ignore
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const selectAll = (select) => {
    if (select) {
      setSelectedIds(pendingReports.map((r) => r._id))
    } else {
      setSelectedIds([])
    }
  }

  const openNewsletterDraft = async (report) => {
    const consolidatedReportId = report.consolidatedReportId?._id || report.consolidatedReportId
    if (!consolidatedReportId) {
      toast.error('The consolidated institutional report is unavailable.')
      return
    }

    setCreatingNewsletterFor(report._id)
    try {
      const response = await newsletterService.generateFromConsolidatedReport(consolidatedReportId)
      toast.success(response.message || 'Newsletter draft is ready for review.')
      navigate('/newsletters', { state: { newsletterId: response.data._id } })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create a newsletter draft.')
    } finally {
      setCreatingNewsletterFor(null)
    }
  }

  const handleConsolidate = async (e) => {
    e.preventDefault()
    const reportIds = selectedIds.filter((id) => pendingReports.some((report) => report._id === id))
    if (reportIds.length === 0) {
      toast.error('Please select at least one coordinator report to consolidate.')
      return
    }

    setConsolidating(true)
    try {
      const res = await reportService.consolidateReports({
        reportIds,
        name: masterName,
        adminNotes,
      })
      toast.success('Master Institutional Report created successfully!')
      setLastMasterReport(res.data)
      setShowModal(false)
      setSelectedIds([])
      try {
        localStorage.removeItem(draftKey)
        setDraftRestored(false)
      } catch (e) {
        // ignore
      }
      loadReports()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to consolidate reports')
    } finally {
      setConsolidating(false)
    }
  }

  const pendingReports = reports.filter((r) => r.status === 'SUBMITTED_TO_ADMIN')
  const consolidatedReports = reports.filter((r) => r.status === 'CONSOLIDATED')
  const selectedPendingIds = selectedIds.filter((id) => pendingReports.some((report) => report._id === id))

  const selectedReportsList = reports.filter((r) => selectedPendingIds.includes(r._id))

  const totalItemsSelected = selectedReportsList.reduce(
    (sum, r) => sum + (r.curatedItems?.length || 0),
    0
  )

  // Merged items from all selected reports for live master preview
  const mergedSelectedItems = useMemo(() => {
    const all = []
    selectedReportsList.forEach((sr) => {
      const items = Array.isArray(sr.curatedItems) ? sr.curatedItems : []
      items.forEach((item) => {
        all.push({
          ...item,
          cluster: sr.cluster || item.cluster || 'Cluster',
          departmentName: sr.department?.name || '',
          coordinatorName: sr.forwardedBy ? `${sr.forwardedBy.firstName} ${sr.forwardedBy.lastName}` : '',
        })
      })
    })
    return all
  }, [selectedReportsList])

  const selectedClusters = useMemo(
    () => [...new Set(selectedReportsList.map((r) => r.cluster).filter(Boolean))],
    [selectedReportsList]
  )

  return (
    <div className="space-y-6">
      {draftRestored && (
        <DraftRestoredBanner
          onClear={clearAdminDraft}
          message="Your selected coordinator reports and draft notes have been restored from your previous session."
        />
      )}
      <p className="text-sm text-[#667085] max-w-3xl">
        Collect cluster reports from all coordinators, review curated faculty activities, and merge
        them into the final institutional newsletter report formatted according to BMSIT standards.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 shadow-sm">
          <div className="text-2xl font-semibold text-[#1B2340]">{reports.length}</div>
          <div className="text-xs text-[#667085] mt-1">Total coordinator reports</div>
        </div>
        <div className="bg-[#FFFBF2] border border-[#F4DBA3] rounded-xl p-5 shadow-sm">
          <div className="text-2xl font-semibold text-[#92400E]">{pendingReports.length}</div>
          <div className="text-xs text-[#B54708] mt-1">Pending consolidation</div>
        </div>
        <div className="bg-[#F0F9F4] border border-[#B7E4CE] rounded-xl p-5 shadow-sm">
          <div className="text-2xl font-semibold text-[#067647]">{consolidatedReports.length}</div>
          <div className="text-xs text-[#2E7D5B] mt-1">Already consolidated</div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E4E7EC] rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-gray-700">
            {selectedPendingIds.length} of {pendingReports.length} Reports Selected ({totalItemsSelected} Activities)
          </span>
          <span className="text-gray-300">·</span>
          <button
            type="button"
            onClick={() => selectAll(true)}
            className="text-xs text-[#1B2340] hover:text-[#C9962C] hover:underline font-medium"
          >
            Select All
          </button>
          <span className="text-gray-300">·</span>
          <button
            type="button"
            onClick={() => selectAll(false)}
            className="text-xs text-gray-500 hover:underline font-medium"
          >
            Clear
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Master Live Preview Button */}
          {selectedPendingIds.length > 0 && (
            <button
              type="button"
              onClick={() => setMasterPreviewOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D5DD] text-[#1B2340] hover:bg-gray-50 text-xs font-semibold transition-colors"
            >
              <LayoutTemplate size={14} className="text-[#8F6317]" /> Preview Master Consolidated Report ({totalItemsSelected})
            </button>
          )}

          <button
            type="button"
            disabled={selectedPendingIds.length === 0}
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-[#C9962C] to-[#E0B563] hover:brightness-105 disabled:opacity-50 text-[#1B2340] text-xs font-semibold px-5 py-2.5 rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Layers size={14} /> Consolidate into Master Report ({selectedPendingIds.length})
          </button>
        </div>
      </div>

      {/* Coordinator Reports Table */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-[#F8F9FB] text-left text-[11px] uppercase tracking-wide text-[#667085]">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={
                      pendingReports.length > 0 &&
                      pendingReports.every((report) => selectedPendingIds.includes(report._id))
                    }
                    onChange={(e) => selectAll(e.target.checked)}
                    className="rounded border-gray-300 text-[#1B2340] focus:ring-[#C9962C] h-4 w-4 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3">Report & Cluster</th>
                <th className="px-4 py-3">Coordinator</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Curated Activities</th>
                <th className="px-4 py-3">Date Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="sticky right-0 z-20 min-w-[210px] bg-[#F8F9FB] px-4 py-3 text-right shadow-[-4px_0_8px_-6px_rgba(16,24,40,0.25)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-400">
                    Loading coordinator submissions…
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                    No coordinator reports submitted yet. When coordinators curate and forward their
                    cluster activities, they will appear here.
                  </td>
                </tr>
              ) : (
                reports.map((report) => {
                  const isSelected = selectedPendingIds.includes(report._id)
                  return (
                    <tr
                      key={report._id}
                      className={`group border-t border-[#EAECF0] hover:bg-[#FAFBFC] transition-colors ${
                        isSelected ? 'bg-[#FFFBF2]/50' : ''
                      }`}
                    >
                      <td className="px-4 py-3 align-middle">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={report.status === 'CONSOLIDATED'}
                          onChange={() => toggleSelect(report._id)}
                          className="rounded border-gray-300 text-[#1B2340] focus:ring-[#C9962C] h-4 w-4 cursor-pointer disabled:opacity-40"
                        />
                      </td>
                      <td className="px-4 py-3 align-middle font-medium text-gray-900">
                        <div className="font-semibold text-[#1B2340]">{report.name}</div>
                        <div className="text-xs text-[#8F6317] font-medium">
                          Cluster: {report.cluster || 'General'}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle text-xs text-gray-600">
                        {report.forwardedBy
                          ? `${report.forwardedBy.firstName} ${report.forwardedBy.lastName}`
                          : 'Coordinator'}
                        <div className="text-[11px] text-gray-400">
                          {report.forwardedBy?.email || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle text-xs text-gray-600">
                        {report.department?.name || 'Department'}
                      </td>
                      <td className="px-4 py-3 align-middle text-xs font-semibold text-gray-800">
                        {report.curatedItems?.length || 0} activities
                      </td>
                      <td className="px-4 py-3 align-middle text-xs text-gray-500">
                        {new Date(report.forwardedAt || report.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            report.status === 'CONSOLIDATED'
                              ? 'bg-[#ECFDF3] text-[#067647]'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {report.status === 'CONSOLIDATED' ? 'Consolidated' : 'Submitted'}
                        </span>
                      </td>
                      <td className="sticky right-0 z-10 min-w-[210px] bg-white px-4 py-3 align-middle text-right shadow-[-4px_0_8px_-6px_rgba(16,24,40,0.25)] group-hover:bg-[#FAFBFC]">
                        <div className="flex flex-col items-end gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewReport(report)}
                            className="text-xs font-semibold text-[#1B2340] hover:text-[#C9962C] hover:underline cursor-pointer"
                          >
                            Preview Formatted Report
                          </button>
                          {report.status === 'CONSOLIDATED' && report.consolidatedReportId && (
                            <button
                              type="button"
                              onClick={() => openNewsletterDraft(report)}
                              disabled={
                                creatingNewsletterFor === report._id ||
                                report.consolidatedReportId.summary?.totalItems === 0
                              }
                              title={
                                report.consolidatedReportId.summary?.totalItems === 0
                                  ? 'This report has no curated activities'
                                  : undefined
                              }
                              className="text-xs font-semibold text-[#9A6B17] hover:text-[#1B2340] hover:underline disabled:opacity-50"
                            >
                              {creatingNewsletterFor === report._id
                                ? 'Preparing draft…'
                                : report.consolidatedReportId.summary?.totalItems === 0
                                ? 'No curated content'
                                : 'Create newsletter draft'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Preview Single Coordinator Formatted Report */}
      {previewReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#FAFAFA]">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-[#1B2340]">{previewReport.name}</h3>
                <p className="text-xs text-gray-500">
                  Cluster: <strong>{previewReport.cluster}</strong> · Coordinator:{' '}
                  {previewReport.forwardedBy
                    ? `${previewReport.forwardedBy.firstName} ${previewReport.forwardedBy.lastName}`
                    : 'Coordinator'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 flex items-center gap-1.5"
                >
                  <Printer size={13} /> Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewReport(null)}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {previewReport.coordinatorComments && (
                <div className="mb-6 bg-[#FBF3E7] border border-[#F4DBA3] rounded-xl p-4 text-xs text-gray-700">
                  <strong className="text-[#8F6317]">Coordinator Summary:</strong>{' '}
                  {previewReport.coordinatorComments}
                </div>
              )}

              <FormattedBmsitReportDocument
                title={`Monthly Cluster Report · ${previewReport.cluster || 'Cluster'}`}
                subtitle={`Department of ${previewReport.department?.name || 'Department'} · Forwarded by ${
                  previewReport.forwardedBy?.firstName || ''
                } ${previewReport.forwardedBy?.lastName || ''}`}
                items={previewReport.curatedItems || []}
                clusters={[previewReport.cluster].filter(Boolean)}
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Live Master Institutional Preview of ALL Selected Reports */}
      {masterPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#FAFAFA]">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-[#1B2340]">
                  Master Consolidated Institutional Report Preview
                </h3>
                <p className="text-xs text-gray-500">
                  Aggregated from <strong>{selectedPendingIds.length} Coordinator Reports</strong> ({totalItemsSelected} total verified activities across all clusters)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 flex items-center gap-1.5"
                >
                  <Printer size={13} /> Print / Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMasterPreviewOpen(false)
                    setShowModal(true)
                  }}
                  className="px-4 py-1.5 rounded-md bg-[#1B2340] text-white text-xs font-semibold hover:bg-[#283259] flex items-center gap-1.5"
                >
                  <Layers size={13} /> Consolidate This Report
                </button>
                <button
                  type="button"
                  onClick={() => setMasterPreviewOpen(false)}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <FormattedBmsitReportDocument
                title="BMSIT&M Institutional Monthly Newsletter Report"
                subtitle={`Consolidated from ${selectedPendingIds.length} cluster reports (${selectedClusters.join(', ')})`}
                items={mergedSelectedItems}
                clusters={selectedClusters}
              />
            </div>
          </div>
        </div>
      )}

      {/* Consolidation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Consolidate into Final Institutional Report
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                You are consolidating <strong className="text-gray-900">{selectedPendingIds.length} coordinator reports</strong> containing{' '}
                <strong className="text-[#1B2340]">{totalItemsSelected} activities</strong> into the
                single master institutional newsletter report following the BMSIT sequence.
              </p>
            </div>

            <form onSubmit={handleConsolidate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Master Report Name
                </label>
                <input
                  type="text"
                  required
                  value={masterName}
                  onChange={(e) => setMasterName(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#C9962C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Executive Remarks / Editorial Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="e.g. Master consolidation approved by Principal and Editorial Board for January 2026 newsletter publication."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#C9962C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={consolidating}
                  className="px-5 py-2 bg-[#1B2340] text-white rounded-md text-xs font-semibold hover:bg-[#283259] disabled:opacity-50"
                >
                  {consolidating ? 'Consolidating…' : 'Generate Master Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
