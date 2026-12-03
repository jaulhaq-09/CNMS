import React, { useState, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  FileText,
  CheckCircle,
  Clock,
  Layers,
  Eye,
  Printer,
  Calendar,
  User,
  Building,
  LayoutTemplate,
  Trash2,
  Search,
  RefreshCw,
  Award,
} from 'lucide-react'
import reportService from '../../services/reportService'
import { DraftRestoredBanner } from '../../hooks/useFormDraft'
import FormattedBmsitReportDocument, {
  groupActivitiesByMomentum,
} from './FormattedBmsitReportDocument'

export default function AdminConsolidationCenter() {
  const location = useLocation()
  const navigate = useNavigate()
  const [reports, setReports] = useState([])
  const [masterReports, setMasterReports] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [consolidating, setConsolidating] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [previewReport, setPreviewReport] = useState(null)
  const [masterPreviewOpen, setMasterPreviewOpen] = useState(false)
  const [masterName, setMasterName] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [excludeNil, setExcludeNil] = useState(true)
  const [draftRestored, setDraftRestored] = useState(false)

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('CLUSTER') // 'CLUSTER' | 'NEWEST' | 'PENDING_FIRST' | 'DEPARTMENT'
  const [groupByCluster, setGroupByCluster] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteMasterId, setConfirmDeleteMasterId] = useState(null)
  const [deletingMasterId, setDeletingMasterId] = useState(null)

  const draftKey = 'cnms_draft_admin_consolidation'

  useEffect(() => {
    loadReports()
  }, [])

  useEffect(() => {
    const requestedPreviewId = location.state?.previewReportId
    if (requestedPreviewId && reports.length > 0) {
      const match = reports.find((r) => r._id === requestedPreviewId)
      if (match) setPreviewReport(match)
    }
  }, [location.state?.previewReportId, reports])

  const loadReports = async () => {
    setLoading(true)
    try {
      const [coordRes, masterRes] = await Promise.all([
        reportService.getCoordinatorReports(),
        reportService.getMasterReports(),
      ])
      const data = coordRes.data || []
      const masters = masterRes.data || []
      setReports(data)
      setMasterReports(masters)

      const requestedPreviewId = location.state?.previewReportId
      if (requestedPreviewId) {
        const match = data.find((r) => r._id === requestedPreviewId)
        if (match) setPreviewReport(match)
      }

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
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load reports')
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
      } catch {
        // ignore storage errors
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
    } catch {
      // ignore
    }
  }

  const pendingReports = useMemo(
    () => reports.filter((r) => r.status === 'SUBMITTED_TO_ADMIN'),
    [reports]
  )
  const consolidatedReports = useMemo(
    () => reports.filter((r) => r.status === 'CONSOLIDATED'),
    [reports]
  )

  const selectedPendingIds = useMemo(
    () => selectedIds.filter((id) => pendingReports.some((report) => report._id === id)),
    [selectedIds, pendingReports]
  )

  const selectedReportsList = useMemo(
    () =>
      reports
        .filter((r) => selectedPendingIds.includes(r._id))
        .sort((a, b) =>
          String(a.cluster || '').localeCompare(String(b.cluster || ''), undefined, {
            numeric: true,
            sensitivity: 'base',
          })
        ),
    [reports, selectedPendingIds]
  )

  const totalItemsSelected = useMemo(
    () => selectedReportsList.reduce((sum, r) => sum + (r.curatedItems?.length || 0), 0),
    [selectedReportsList]
  )

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = reports.filter((report) => {
      if (statusFilter === 'PENDING' && report.status !== 'SUBMITTED_TO_ADMIN') return false
      if (statusFilter === 'CONSOLIDATED' && report.status !== 'CONSOLIDATED') return false
      if (!q) return true

      const coordinatorName = report.forwardedBy
        ? `${report.forwardedBy.firstName || ''} ${report.forwardedBy.lastName || ''} ${report.forwardedBy.email || ''}`
        : ''
      const haystack = [
        report.name,
        report.cluster,
        report.department?.name,
        coordinatorName,
        report.consolidatedReportId?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return haystack.includes(q)
    })

    const dateDiff = (a, b) =>
      new Date(b.forwardedAt || b.createdAt) - new Date(a.forwardedAt || a.createdAt)
    const clusterCmp = (a, b) =>
      String(a.cluster || '').localeCompare(String(b.cluster || ''), undefined, {
        numeric: true,
        sensitivity: 'base',
      })

    return [...list].sort((a, b) => {
      if (sortBy === 'NEWEST') return dateDiff(a, b)
      if (sortBy === 'PENDING_FIRST') {
        const aPend = a.status === 'SUBMITTED_TO_ADMIN' ? 0 : 1
        const bPend = b.status === 'SUBMITTED_TO_ADMIN' ? 0 : 1
        if (aPend !== bPend) return aPend - bPend
        return clusterCmp(a, b) || dateDiff(a, b)
      }
      if (sortBy === 'DEPARTMENT') {
        const deptCmp = String(a.department?.name || '').localeCompare(String(b.department?.name || ''))
        if (deptCmp !== 0) return deptCmp
        return clusterCmp(a, b) || dateDiff(a, b)
      }
      return clusterCmp(a, b) || dateDiff(a, b)
    })
  }, [reports, statusFilter, searchQuery, sortBy])

  const filteredPendingReports = useMemo(
    () => filteredReports.filter((r) => r.status === 'SUBMITTED_TO_ADMIN'),
    [filteredReports]
  )

  const groupedPendingByCluster = useMemo(() => {
    const map = new Map()
    filteredPendingReports.forEach((report) => {
      const key = report.cluster || 'General'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(report)
    })
    return [...map.entries()].map(([cluster, clusterReports]) => ({
      cluster,
      reports: clusterReports,
    }))
  }, [filteredPendingReports])

  const filteredMasterReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return masterReports
    return masterReports.filter((m) => {
      const sourceClusters = (m.sourceReportIds || []).map((sr) => sr?.cluster).filter(Boolean).join(' ')
      return [m.name, m.description, m.newsletter?.name, sourceClusters]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [masterReports, searchQuery])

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

  const handleDeleteReport = async (report) => {
    setDeletingId(report._id)
    try {
      await reportService.deleteCoordinatorReport(report._id)
      setReports((prev) => prev.filter((r) => r._id !== report._id))
      setSelectedIds((prev) => prev.filter((id) => id !== report._id))
      if (previewReport?._id === report._id) setPreviewReport(null)
      setConfirmDeleteId(null)
      toast.success(`Deleted "${report.name || 'coordinator report'}".`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete coordinator report.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleDeleteMasterReport = async (master) => {
    setDeletingMasterId(master._id)
    try {
      await reportService.deleteMasterReport(master._id)
      setConfirmDeleteMasterId(null)
      toast.success(`Deleted master report "${master.name}".`)
      loadReports()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete master report.')
    } finally {
      setDeletingMasterId(null)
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
        excludeNil,
      })
      const createdMasterId = res?.data?._id
      toast.success('Master report consolidated! Redirecting to Newsletters…')
      setShowModal(false)
      setSelectedIds([])
      try {
        localStorage.removeItem(draftKey)
        setDraftRestored(false)
      } catch {
        // ignore
      }
      navigate('/newsletters', { state: { masterReportId: createdMasterId } })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to consolidate reports')
    } finally {
      setConsolidating(false)
    }
  }

  // Merged items from all selected reports for live master preview (grouped by BMSIT section)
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
    return groupActivitiesByMomentum(all).flatMap((sec) => sec.items)
  }, [selectedReportsList])

  const selectedClusters = useMemo(
    () => [...new Set(selectedReportsList.map((r) => r.cluster).filter(Boolean))],
    [selectedReportsList]
  )

  const totalPendingActivities = useMemo(
    () => pendingReports.reduce((sum, r) => sum + (r.curatedItems?.length || 0), 0),
    [pendingReports]
  )

  return (
    <div className="space-y-5 font-sans">
      {draftRestored && (
        <DraftRestoredBanner
          onClear={clearAdminDraft}
          message="Your selected coordinator reports and draft notes have been restored from your previous session."
        />
      )}

      <p className="text-sm text-[#475569] max-w-3xl">
        Collect forwarded formatted reports from all coordinators, consolidate them so every activity
        and photo sits under its corresponding BMSIT newsletter section, and generate the final newsletter.
      </p>

      {/* Summary / Filter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('PENDING')}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            statusFilter === 'PENDING'
              ? 'bg-[#FFFBF2] border-[#D4A037] ring-2 ring-[#D4A037]/25 shadow-sm'
              : 'bg-[#FFFBF2] border-[#F4DBA3] hover:border-[#D4A037] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-serif text-2xl font-semibold text-[#92400E] tabular-nums">{pendingReports.length}</span>
            <span className="p-2 rounded-xl bg-amber-100 text-amber-800">
              <Clock size={16} />
            </span>
          </div>
          <div className="text-xs font-medium text-[#B54708] mt-1">
            Pending coordinator reports · {totalPendingActivities} activities
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-white border-[#1E3A8A] ring-2 ring-[#1E3A8A]/20 shadow-sm'
              : 'bg-white border-[#DCE5F2] hover:border-[#2563EB] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-serif text-2xl font-semibold text-[#0B152B] tabular-nums">
              {pendingReports.length + masterReports.length}
            </span>
            <span className="p-2 rounded-xl bg-[#EEF2FF] text-[#1E3A8A]">
              <FileText size={16} />
            </span>
          </div>
          <div className="text-xs font-medium text-[#475569] mt-1">
            All reports ({pendingReports.length} pending · {masterReports.length} consolidated)
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('CONSOLIDATED')}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            statusFilter === 'CONSOLIDATED'
              ? 'bg-[#ECFDF5] border-[#0D9488] ring-2 ring-[#0D9488]/20 shadow-sm'
              : 'bg-[#ECFDF5] border-[#A7F3D0] hover:border-[#0D9488] shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-serif text-2xl font-semibold text-[#0F766E] tabular-nums">{masterReports.length}</span>
            <span className="p-2 rounded-xl bg-emerald-100 text-[#0F766E]">
              <Award size={16} />
            </span>
          </div>
          <div className="text-xs font-medium text-[#0F766E] mt-1">
            Consolidated reports (Final Newsletter)
          </div>
        </button>
      </div>

      {/* Main Unified Toolbar */}
      <div className="bg-white border border-[#DCE5F2] rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Filter Pills */}
          <div className="flex items-center gap-1 bg-[#F2F6FC] p-1 rounded-xl text-xs border border-[#DCE5F2]">
            {[
              { id: 'ALL', label: `All (${pendingReports.length + masterReports.length})` },
              { id: 'PENDING', label: `Pending (${pendingReports.length})` },
              { id: 'CONSOLIDATED', label: `Consolidated (${masterReports.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#0B152B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search + Refresh */}
          <div className="flex items-center gap-2 flex-1 sm:flex-initial sm:min-w-[300px]">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search report, cluster, coordinator…"
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-xl bg-[#F8FAFD] focus:bg-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <button
              type="button"
              onClick={loadReports}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F2] text-xs font-medium text-[#475467] hover:bg-[#F8FAFD] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {/* Selection + Consolidation Bar */}
        <div className="pt-3 border-t border-[#F2F6FC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#0B152B]">
              {selectedPendingIds.length} of {pendingReports.length} Selected ({totalItemsSelected} Activities)
            </span>
            {pendingReports.length > 0 && (
              <>
                <span className="text-gray-300">·</span>
                <button
                  type="button"
                  onClick={() => selectAll(true)}
                  className="text-xs text-[#0B152B] hover:text-[#C9962C] hover:underline font-medium cursor-pointer"
                >
                  Select All Pending
                </button>
                <span className="text-gray-300">·</span>
                <button
                  type="button"
                  onClick={() => selectAll(false)}
                  className="text-xs text-gray-500 hover:underline font-medium cursor-pointer"
                >
                  Clear
                </button>
              </>
            )}

            <select
              aria-label="Sort coordinator reports"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="ml-1 border border-[#DCE5F2] bg-[#FCFCFD] rounded-lg px-2.5 py-1 text-xs font-medium text-[#344054] focus:outline-none focus:border-[#C9962C] cursor-pointer"
            >
              <option value="CLUSTER">Sort: Cluster (1 → N)</option>
              <option value="NEWEST">Sort: Newest First</option>
              <option value="PENDING_FIRST">Sort: Pending First</option>
              <option value="DEPARTMENT">Sort: Department</option>
            </select>

            {sortBy === 'CLUSTER' && groupedPendingByCluster.length > 0 && (
              <button
                type="button"
                onClick={() => setGroupByCluster((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  groupByCluster
                    ? 'border-[#C9962C]/50 bg-[#FFFBF2] text-[#8F6317]'
                    : 'border-[#DCE5F2] bg-white text-[#475467]'
                }`}
              >
                {groupByCluster ? 'Grouped by Cluster' : 'Flat List'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedPendingIds.length > 0 && (
              <button
                type="button"
                onClick={() => setMasterPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D5DD] text-[#0B152B] hover:bg-gray-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LayoutTemplate size={14} className="text-[#8F6317]" /> Preview Merged ({totalItemsSelected})
              </button>
            )}

            <button
              type="button"
              disabled={selectedPendingIds.length === 0}
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#C9962C] to-[#E0B563] hover:brightness-105 disabled:opacity-50 text-[#0B152B] text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Layers size={14} /> Consolidate into Master Report ({selectedPendingIds.length})
            </button>
          </div>
        </div>
      </div>

      {/* Unified Reports List: Pending per cluster (before) + Combined Consolidated (after) */}
      {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-[#DCE5F2] rounded-xl p-5 shadow-sm">
                <div className="h-4 w-1/3 bg-[#F2F6FC] rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-[#F2F6FC] rounded animate-pulse mt-2.5" />
              </div>
            ))}
          </div>
        ) : (
          (() => {
            const showPending = statusFilter === 'ALL' || statusFilter === 'PENDING'
            const showConsolidated = statusFilter === 'ALL' || statusFilter === 'CONSOLIDATED'
            const hasPending = showPending && filteredPendingReports.length > 0
            const hasConsolidated = showConsolidated && filteredMasterReports.length > 0

            if (!hasPending && !hasConsolidated) {
              return (
                <div className="bg-white border border-dashed border-[#D0D5DD] rounded-xl p-10 text-center text-sm text-[#475569]">
                  {reports.length === 0 && masterReports.length === 0
                    ? 'No coordinator reports forwarded yet. Once coordinators consolidate and forward their cluster reports, they will appear here.'
                    : 'No reports match the current filter.'}
                </div>
              )
            }

            const renderPendingCard = (report) => {
              const isSelected = selectedPendingIds.includes(report._id)
              const items = Array.isArray(report.curatedItems) ? report.curatedItems : []
              const coordinatorName = report.forwardedBy
                ? `${report.forwardedBy.firstName || ''} ${report.forwardedBy.lastName || ''}`.trim() ||
                  report.forwardedBy.email ||
                  'Coordinator'
                : 'Coordinator'
              const isConfirmingDelete = confirmDeleteId === report._id
              const isDeleting = deletingId === report._id

              return (
                <div
                  key={report._id}
                  className={`bg-white rounded-xl border shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all ${
                    isSelected
                      ? 'border-[#C9962C] ring-2 ring-[#C9962C]/15'
                      : 'border-[#F4DBA3]'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="pt-0.5 shrink-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(report._id)}
                        aria-label={`Select ${report.name}`}
                        className="rounded border-gray-300 text-[#0B152B] focus:ring-[#C9962C] h-4 w-4 cursor-pointer"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-semibold text-[#0B152B] truncate">
                          {report.name}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                          Pending Consolidation
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F8F9FB] border border-[#DCE5F2] text-[11px] font-semibold text-[#8F6317]">
                          {report.cluster || 'General'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[11px] font-semibold text-[#0B152B]">
                          {items.length} {items.length === 1 ? 'activity' : 'activities'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1">
                          <User size={12} className="text-[#94A3B8]" />
                          <strong className="font-medium text-[#344054]">{coordinatorName}</strong>
                          {report.forwardedBy?.email && (
                            <span className="text-[#94A3B8]">({report.forwardedBy.email})</span>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Building size={12} className="text-[#94A3B8]" />
                          {report.department?.name || 'Department'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-[#94A3B8]" />
                          {new Date(report.forwardedAt || report.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      {report.coordinatorComments && (
                        <p className="text-xs text-[#475467] bg-[#F8F9FB] border-l-2 border-[#C9962C] px-3 py-1.5 rounded-r">
                          <span className="font-semibold text-[#0B152B]">Coordinator note:</span>{' '}
                          {report.coordinatorComments}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => setPreviewReport(report)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Eye size={13} /> Preview Report
                    </button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteReport(report)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {isDeleting ? 'Deleting…' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(report._id)}
                        title="Delete this forwarded report"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              )
            }

            const renderCombinedConsolidatedCard = (master) => {
              const items = Array.isArray(master.curatedItems) ? master.curatedItems : []
              const sourceClusters = [
                ...new Set(
                  (master.sourceReportIds || []).map((sr) => sr?.cluster).filter(Boolean)
                ),
              ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
              const isConfirmingDelete = confirmDeleteMasterId === master._id
              const isDeleting = deletingMasterId === master._id

              return (
                <div
                  key={master._id}
                  className="bg-white rounded-xl border border-[#B7E4CE] shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      title="Combined consolidated report"
                      className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 shrink-0"
                    >
                      <CheckCircle size={13} />
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-semibold text-[#0B152B] truncate">
                          {master.name}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#0F766E]">
                          Consolidated
                        </span>
                        {sourceClusters.map((cl) => (
                          <span
                            key={cl}
                            className="px-2 py-0.5 rounded-md bg-[#F8F9FB] border border-[#DCE5F2] text-[11px] font-semibold text-[#8F6317]"
                          >
                            {cl}
                          </span>
                        ))}
                        <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[11px] font-semibold text-[#0B152B]">
                          {items.length} {items.length === 1 ? 'activity' : 'activities'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
                        <span>
                          Combined{' '}
                          <strong className="text-[#0B152B]">
                            {master.summary?.totalCoordinators || master.sourceReportIds?.length || 0}
                          </strong>{' '}
                          cluster report(s)
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-[#94A3B8]" />
                          {new Date(master.summary?.consolidatedAt || master.createdAt).toLocaleDateString()}
                        </span>
                        {master.newsletter && (
                          <span className="text-[11px] text-[#8F6317] font-semibold">
                            Newsletter: {master.newsletter.status}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => navigate('/newsletters', { state: { masterReportId: master._id } })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Eye size={13} /> Preview Report
                    </button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteMasterReport(master)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {isDeleting ? 'Deleting…' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteMasterId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMasterId(master._id)}
                        title="Delete consolidated report and restore source reports to Pending"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              )
            }

            return (
              <div className="space-y-6">
                {/* Pending Coordinator Reports (shown individually per cluster before consolidation) */}
                {hasPending && (
                  sortBy === 'CLUSTER' && groupByCluster ? (
                    <div className="space-y-5">
                      {groupedPendingByCluster.map((group) => (
                        <div key={group.cluster} className="space-y-2.5">
                          <div className="flex items-center gap-2 px-1">
                            <span className="px-2.5 py-0.5 rounded-md bg-[#0B152B] text-white text-xs font-bold uppercase tracking-wide">
                              {group.cluster}
                            </span>
                            <span className="text-xs font-medium text-[#475569]">
                              {group.reports.length} {group.reports.length === 1 ? 'report' : 'reports'}
                            </span>
                          </div>
                          <div className="space-y-2.5">
                            {group.reports.map(renderPendingCard)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3">{filteredPendingReports.map(renderPendingCard)}</div>
                  )
                )}

                {/* Consolidated Reports (combined — 1 card & 1 Preview Report per consolidation) */}
                {hasConsolidated && (
                  <div className="space-y-2.5">
                    {hasPending && (
                      <div className="flex items-center gap-2 px-1 pt-1">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#0F766E] text-white text-xs font-bold uppercase tracking-wide">
                          Combined Consolidated Reports
                        </span>
                        <span className="text-xs font-medium text-[#475569]">
                          {filteredMasterReports.length}
                        </span>
                      </div>
                    )}
                    <div className="space-y-3">
                      {filteredMasterReports.map(renderCombinedConsolidatedCard)}
                    </div>
                  </div>
                )}
              </div>
            )
          })()
      )}

      {/* MODAL 1: Fullscreen Preview of Single Coordinator Formatted Report */}
      {previewReport && (
        <FormattedBmsitReportDocument
          enableReader
          defaultFullscreen
          onClose={() => setPreviewReport(null)}
          title={`Monthly Cluster Report · ${previewReport.cluster || 'Cluster'}`}
          subtitle={`Department of ${previewReport.department?.name || 'Department'} · Forwarded by ${
            previewReport.forwardedBy?.firstName || ''
          } ${previewReport.forwardedBy?.lastName || ''}`}
          items={previewReport.curatedItems || []}
          readerActions={
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <Printer size={13} /> Print / PDF
            </button>
          }
        />
      )}

      {/* MODAL 2: Fullscreen Live Merged Preview of Selected Pending Coordinator Reports */}
      {masterPreviewOpen && (
        <FormattedBmsitReportDocument
          enableReader
          defaultFullscreen
          onClose={() => setMasterPreviewOpen(false)}
          title="BMSIT&M Institutional Monthly Newsletter Report"
          subtitle={`Merged preview from ${selectedPendingIds.length} cluster reports (${selectedClusters.join(', ')})`}
          items={mergedSelectedItems}
          readerActions={
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Printer size={13} /> Print / Export PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setMasterPreviewOpen(false)
                  setShowModal(true)
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#E0B563] text-[#0B152B] text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Layers size={12} /> Consolidate This Report
              </button>
            </>
          }
        />
      )}

      {/* Consolidation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#0B152B]">
                Consolidate into Final Institutional Report
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Merging <strong className="text-gray-900">{selectedPendingIds.length} coordinator report(s)</strong> containing{' '}
                <strong className="text-[#0B152B]">{totalItemsSelected} activities</strong> so every
                description and photo sits under its corresponding BMSIT newsletter section.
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
                  placeholder="e.g. Master consolidation approved by Principal and Editorial Board for monthly newsletter publication."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#C9962C]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={excludeNil}
                  onChange={(e) => setExcludeNil(e.target.checked)}
                  className="rounded border-gray-300 text-[#0B152B] focus:ring-[#C9962C] h-4 w-4"
                />
                <span>Automatically omit &ldquo;NIL&rdquo; / empty entries with no photos</span>
              </label>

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
                  className="px-5 py-2 bg-[#0B152B] text-white rounded-md text-xs font-semibold hover:bg-[#283259] disabled:opacity-50"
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
