import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import {
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Pencil,
  Printer,
  RotateCcw,
  Send,
  Square,
  StickyNote,
  Trash2,
} from 'lucide-react'
import reportService from '../../services/reportService'
import eventService from '../../services/eventService'
import publicationService from '../../services/publicationService'
import patentService from '../../services/patentService'
import facultyAchievementService from '../../services/facultyAchievementService'
import nptelService from '../../services/nptelService'
import collegeLogo from '../../assets/college-logo.jpg'
import { compareSubmissionOrder, groupSubmissionsByTopic } from '../../config/reportWizardSteps'
import FormattedBmsitReportDocument, { photoSrc } from './FormattedBmsitReportDocument'

const serviceForType = (type) =>
  type === 'PUBLICATION'
    ? publicationService
    : type === 'PATENT'
      ? patentService
      : type === 'ACHIEVEMENT'
        ? facultyAchievementService
        : type === 'NPTEL'
          ? nptelService
          : eventService

const isAutoTitle = (name = '') => /\s-\s\d{4}-\d{2}-\d{2}$/.test(String(name).trim())

const isNilEntry = (it = {}) => {
  const photos = Array.isArray(it.photos) ? it.photos.filter(Boolean) : []
  if (photos.length > 0) return false
  const desc = String(it.description || '').trim()
  const after = String(it.descriptionAfter || '').trim()
  if (after) return false
  if (!desc) return true
  return /^(nil|n\/a|na|none|-+)$/i.test(desc.replace(/\.+$/, '').trim())
}

const buildItemsFingerprint = (items = []) =>
  JSON.stringify(
    (Array.isArray(items) ? items : [])
      .filter((it) => it && it.included !== false && !isNilEntry(it))
      .map((it) => ({
        id: String(it.id || it._id || ''),
        title: String(it.title || it.eventName || '').trim(),
        description: String(it.description || '').trim(),
        descriptionAfter: String(it.descriptionAfter || '').trim(),
        category: String(it.category || it.type || ''),
        coordinatorRemarks: String(it.coordinatorRemarks || '').trim(),
        photos: (Array.isArray(it.photos) ? it.photos : [])
          .map((p) => String(p?.url || p || '').trim())
          .filter(Boolean)
          .sort(),
      }))
      .sort((a, b) =>
        `${a.id}|${a.title}|${a.description}`.localeCompare(`${b.id}|${b.title}|${b.description}`)
      )
  )

const toTopicItem = (it) => ({
  ...it,
  itemType:
    it.itemType ||
    (it.type === 'PUBLICATION'
      ? 'publication'
      : it.type === 'PATENT'
        ? 'patent'
        : it.type === 'ACHIEVEMENT'
          ? 'achievement'
          : 'event'),
  activityCategory:
    it.activityCategory ||
    it.category ||
    (it.type === 'NPTEL' ? 'NPTEL' : undefined),
  eventDate: it.eventDate || it.date,
})

export default function CoordinatorClusterReport() {
  const currentUser = useSelector((state) => state.auth?.user)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(false)
  const [consolidating, setConsolidating] = useState(false)
  const [forwarding, setForwarding] = useState(false)
  const [consolidatedDraft, setConsolidatedDraft] = useState(null)
  const [draftPreviewOpen, setDraftPreviewOpen] = useState(false)
  const [excludeNil, setExcludeNil] = useState(true)
  const [deletingDraft, setDeletingDraft] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [coordinatorComments, setCoordinatorComments] = useState('')
  const [reportName, setReportName] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'SUBMITTED' | 'APPROVED'
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previousReports, setPreviousReports] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [draftRestored, setDraftRestored] = useState(false)

  // Inline item actions
  const [editingId, setEditingId] = useState(null)
  const [editDraft, setEditDraft] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [sendBackId, setSendBackId] = useState(null)
  const [sendBackNote, setSendBackNote] = useState('')
  const [itemActionId, setItemActionId] = useState(null)
  const [approvingAll, setApprovingAll] = useState(false)
  const [confirmDeleteFacultyKey, setConfirmDeleteFacultyKey] = useState(null)
  const [deletingFacultyKey, setDeletingFacultyKey] = useState(null)
  const [hideNil, setHideNil] = useState(true)
  const [expandedFaculty, setExpandedFaculty] = useState({})
  const [openNoteIds, setOpenNoteIds] = useState({})

  const userClusters = currentUser?.clusters || []
  const [selectedCluster, setSelectedCluster] = useState(userClusters[0] || '')

  const draftKey = `cnms_draft_coord_report_${currentUser?._id || 'anon'}_${selectedCluster || 'default'}`

  useEffect(() => {
    loadClusterActivities()
    loadReportsHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCluster])

  const loadClusterActivities = async () => {
    setLoading(true)
    try {
      const res = await reportService.getApprovedActivities({
        cluster: selectedCluster || undefined,
        includePending: 'true',
      })

      let savedDraft = null
      try {
        const raw = localStorage.getItem(draftKey)
        if (raw) savedDraft = JSON.parse(raw)
      } catch {
        /* ignore */
      }

      const items = (res.data || [])
        .map((it) => {
          const wasSaved = savedDraft?.items?.[it.id]
          return {
            ...it,
            status: it.status || 'APPROVED',
            included: wasSaved !== undefined ? wasSaved.included : true,
            coordinatorRemarks: wasSaved?.coordinatorRemarks || '',
          }
        })
        .sort((a, b) => compareSubmissionOrder(toTopicItem(a), toTopicItem(b)))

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
      toast.error(err.response?.data?.message || 'Failed to load cluster submissions')
    } finally {
      setLoading(false)
    }
  }

  // Auto-save coordinator curation state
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
      loadClusterActivities()
      toast.success('Saved selections reset.')
    } catch {
      /* ignore */
    }
  }

  const loadReportsHistory = async () => {
    try {
      const res = await reportService.getAll(1, 50)
      const clusterReports = (res.data || []).filter(
        (r) => r.type === 'CLUSTER_REPORT' || r.status === 'SUBMITTED_TO_ADMIN' || r.status === 'CONSOLIDATED'
      )
      setPreviousReports(clusterReports)

      const matchingDraft = clusterReports.find(
        (r) =>
          r.status === 'DRAFT' &&
          (!selectedCluster || !r.cluster || r.cluster === selectedCluster)
      )
      setConsolidatedDraft(matchingDraft || null)
      if (matchingDraft?.name) setReportName((prev) => prev || matchingDraft.name)
      if (matchingDraft?.coordinatorComments) {
        setCoordinatorComments((prev) => prev || matchingDraft.coordinatorComments)
      }
      if (Array.isArray(matchingDraft?.curatedItems) && matchingDraft.curatedItems.length > 0) {
        const remarkMap = new Map(
          matchingDraft.curatedItems
            .filter((ci) => ci && (ci.id || ci._id) && ci.coordinatorRemarks)
            .map((ci) => [String(ci.id || ci._id), ci.coordinatorRemarks])
        )
        if (remarkMap.size > 0) {
          setActivities((prev) =>
            prev.map((it) =>
              !it.coordinatorRemarks && remarkMap.has(String(it.id))
                ? { ...it, coordinatorRemarks: remarkMap.get(String(it.id)) }
                : it
            )
          )
        }
      }
    } catch {
      /* non-fatal */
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
    setActivities((prev) =>
      prev.map((it) => (it.status !== 'SUBMITTED' ? { ...it, included: select } : it))
    )
  }

  const notifyOtherViews = () => {
    window.dispatchEvent(new Event('cnms:submissions-updated'))
  }

  const removeItemFromState = (id) => {
    setActivities((prev) => prev.filter((it) => it.id !== id))
    notifyOtherViews()
  }

  const handleApproveItem = async (item) => {
    const svc = serviceForType(item.type)
    if (!svc.approve) return
    setItemActionId(item.id)
    try {
      await svc.approve(item.id)
      toast.success('Approved and added to Preview.')
      setActivities((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'APPROVED', included: true } : it))
      )
      notifyOtherViews()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not approve submission.')
    } finally {
      setItemActionId(null)
    }
  }

  const handleApproveAllPending = async () => {
    const pendingList = activities.filter((it) => it.status === 'SUBMITTED' && serviceForType(it.type).approve)
    if (pendingList.length === 0) return
    setApprovingAll(true)
    const approvedSet = new Set()
    let failed = 0
    for (const item of pendingList) {
      try {
        await serviceForType(item.type).approve(item.id)
        approvedSet.add(item.id)
      } catch {
        failed += 1
      }
    }
    if (approvedSet.size > 0) {
      setActivities((prev) =>
        prev.map((it) => (approvedSet.has(it.id) ? { ...it, status: 'APPROVED', included: true } : it))
      )
      toast.success(`Approved ${approvedSet.size} submission(s).`)
      notifyOtherViews()
    }
    if (failed > 0) {
      toast.error(`${failed} submission(s) could not be approved.`)
    }
    setApprovingAll(false)
  }

  const startEdit = (item) => {
    setSendBackId(null)
    setConfirmDeleteId(null)
    setEditingId(item.id)
    if (item.type === 'PUBLICATION') {
      setEditDraft({ title: item.title || '', venueName: item.venueName || item.journalOrConference || '' })
    } else if (item.type === 'PATENT') {
      setEditDraft({ title: item.title || '', grantingAuthority: item.grantingAuthority || '' })
    } else if (item.type === 'ACHIEVEMENT') {
      setEditDraft({ title: item.title || '', description: item.description || '' })
    } else if (item.type === 'NPTEL') {
      setEditDraft({ title: item.title || '' })
    } else {
      setEditDraft({
        eventName: item.eventName || item.title || '',
        description: item.description || '',
        descriptionAfter: item.descriptionAfter || '',
      })
    }
  }

  const handleSaveEdit = async (item) => {
    const svc = serviceForType(item.type)
    const payload =
      item.type === 'EVENT'
        ? {
            eventName: editDraft.eventName,
            description: editDraft.description,
            descriptionAfter: editDraft.descriptionAfter,
          }
        : item.type === 'PUBLICATION'
          ? { title: editDraft.title, venueName: editDraft.venueName }
          : item.type === 'PATENT'
            ? { title: editDraft.title, grantingAuthority: editDraft.grantingAuthority }
            : item.type === 'NPTEL'
              ? { courseName: editDraft.title }
              : { title: editDraft.title, description: editDraft.description }

    setSavingId(item.id)
    try {
      await svc.update(item.id, payload)
      setActivities((prev) =>
        prev.map((it) => {
          if (it.id !== item.id) return it
          return {
            ...it,
            title: payload.eventName || payload.title || payload.courseName || it.title,
            eventName: payload.eventName ?? it.eventName,
            description: payload.description ?? it.description,
            descriptionAfter: payload.descriptionAfter ?? it.descriptionAfter,
            venueName: payload.venueName ?? it.venueName,
            journalOrConference: payload.venueName ?? it.journalOrConference,
            grantingAuthority: payload.grantingAuthority ?? it.grantingAuthority,
          }
        })
      )
      setEditingId(null)
      setEditDraft({})
      toast.success('Changes saved — preview updated.')
      notifyOtherViews()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save changes.')
    } finally {
      setSavingId(null)
    }
  }

  const handleDeleteItem = async (item) => {
    const svc = serviceForType(item.type)
    setItemActionId(item.id)
    try {
      await svc.delete(item.id)
      toast.success('Activity deleted permanently.')
      setConfirmDeleteId(null)
      removeItemFromState(item.id)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete activity.')
    } finally {
      setItemActionId(null)
    }
  }

  const handleSendBackItem = async (item) => {
    const note = sendBackNote.trim()
    if (!note) {
      toast.error('Please enter correction instructions before resending to faculty.')
      return
    }
    const svc = serviceForType(item.type)
    if (!svc.reject) return
    setItemActionId(item.id)
    try {
      await svc.reject(item.id, note)
      toast.success('Sent back to faculty for revision.')
      setSendBackId(null)
      setSendBackNote('')
      removeItemFromState(item.id)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend activity.')
    } finally {
      setItemActionId(null)
    }
  }

  const handleDeleteAllForFaculty = async (group) => {
    setDeletingFacultyKey(group.key)
    const deletedIds = new Set()
    let failed = 0
    for (const item of group.items) {
      try {
        await serviceForType(item.type).delete(item.id)
        deletedIds.add(item.id)
      } catch {
        failed += 1
      }
    }
    if (deletedIds.size > 0) {
      setActivities((prev) => prev.filter((it) => !deletedIds.has(it.id)))
      toast.success(`Deleted ${deletedIds.size} item(s) from ${group.name}.`)
      notifyOtherViews()
    }
    if (failed > 0) {
      toast.error(`${failed} item(s) from ${group.name} could not be deleted.`)
    }
    setConfirmDeleteFacultyKey(null)
    setDeletingFacultyKey(null)
  }

  const handleApproveAllForFaculty = async (group) => {
    const pendingList = group.items.filter(
      (it) => it.status === 'SUBMITTED' && serviceForType(it.type).approve
    )
    if (pendingList.length === 0) return
    setApprovingAll(true)
    const approvedSet = new Set()
    let failed = 0
    for (const item of pendingList) {
      try {
        await serviceForType(item.type).approve(item.id)
        approvedSet.add(item.id)
      } catch {
        failed += 1
      }
    }
    if (approvedSet.size > 0) {
      setActivities((prev) =>
        prev.map((it) => (approvedSet.has(it.id) ? { ...it, status: 'APPROVED', included: true } : it))
      )
      toast.success(`Approved ${approvedSet.size} item(s) from ${group.name}.`)
      notifyOtherViews()
    }
    if (failed > 0) {
      toast.error(`${failed} item(s) from ${group.name} could not be approved.`)
    }
    setApprovingAll(false)
  }

  const pendingActivities = activities.filter((it) => it.status === 'SUBMITTED')
  const approvedActivities = activities.filter((it) => it.status !== 'SUBMITTED')
  const includedActivities = approvedActivities.filter((it) => it.included !== false)
  const includedCount = includedActivities.length
  const contentIncludedCount = includedActivities.filter((it) => !isNilEntry(it)).length
  const nilCount = activities.filter((it) => isNilEntry(it)).length

  const activeClusterName = selectedCluster || currentUser?.clusters?.[0] || ''
  const clusterForwardedReports = React.useMemo(
    () =>
      previousReports.filter(
        (r) =>
          (r.status === 'SUBMITTED_TO_ADMIN' || r.status === 'CONSOLIDATED') &&
          (!activeClusterName || !r.cluster || r.cluster === activeClusterName)
      ),
    [previousReports, activeClusterName]
  )

  const currentContentFingerprint = React.useMemo(
    () => buildItemsFingerprint(includedActivities),
    [includedActivities]
  )

  const matchingForwardedReport = React.useMemo(() => {
    if (contentIncludedCount === 0) return null
    return (
      clusterForwardedReports.find(
        (r) => buildItemsFingerprint(r.curatedItems || []) === currentContentFingerprint
      ) || null
    )
  }, [clusterForwardedReports, currentContentFingerprint, contentIncludedCount])

  const pendingAdminReport = React.useMemo(
    () => clusterForwardedReports.find((r) => r.status === 'SUBMITTED_TO_ADMIN') || null,
    [clusterForwardedReports]
  )

  const handleConsolidateCluster = async () => {
    if (contentIncludedCount === 0) {
      toast.error('Please approve and select at least one faculty submission to consolidate.')
      return
    }
    if (matchingForwardedReport) {
      toast('This exact cluster report has already been forwarded to Admin.')
      return
    }

    setConsolidating(true)
    try {
      const res = await reportService.consolidateClusterReport({
        reportId: consolidatedDraft?._id,
        name: reportName,
        cluster: selectedCluster || currentUser?.clusters?.[0] || 'Cluster',
        department: currentUser?.department?._id || currentUser?.department,
        curatedItems: includedActivities,
        coordinatorComments,
        excludeNil,
      })
      setConsolidatedDraft(res.data)
      toast.success(
        `Consolidated ${res.data?.curatedItems?.length || includedCount} items into your cluster report. Review it and click Forward to Admin.`
      )
      loadReportsHistory()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to consolidate cluster submissions.')
    } finally {
      setConsolidating(false)
    }
  }

  const handleDeleteDraftReport = async (draftId) => {
    setDeletingDraft(true)
    try {
      await reportService.delete(draftId)
      if (consolidatedDraft?._id === draftId) setConsolidatedDraft(null)
      toast.success('Consolidated draft deleted.')
      loadReportsHistory()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete consolidated draft.')
    } finally {
      setDeletingDraft(false)
    }
  }

  const handleForwardReport = async (e) => {
    e.preventDefault()
    if (!consolidatedDraft?._id) {
      toast.error('Please consolidate your cluster report first before forwarding to Admin.')
      return
    }

    setForwarding(true)
    try {
      await reportService.forwardClusterReportById(consolidatedDraft._id, {
        name: reportName,
        coordinatorComments,
      })
      toast.success('Consolidated cluster report forwarded to Admin successfully!')
      setShowConfirmModal(false)
      setConsolidatedDraft(null)
      setCoordinatorComments('')
      try {
        localStorage.removeItem(draftKey)
        setDraftRestored(false)
      } catch {
        /* ignore */
      }
      loadReportsHistory()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to forward report to Admin')
    } finally {
      setForwarding(false)
    }
  }

  const filteredActivities = activities.filter((it) => {
    if (hideNil && isNilEntry(it)) return false
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'SUBMITTED'
          ? it.status === 'SUBMITTED'
          : it.status !== 'SUBMITTED'
    const matchesCat =
      categoryFilter === 'ALL' ? true : it.type === categoryFilter || it.category === categoryFilter
    return matchesStatus && matchesCat
  })

  const visibleScopeActivities = activities.filter((it) => !(hideNil && isNilEntry(it)))
  const visiblePendingCount = visibleScopeActivities.filter((it) => it.status === 'SUBMITTED').length
  const visibleApprovedCount = visibleScopeActivities.filter((it) => it.status !== 'SUBMITTED').length

  const facultyGroups = React.useMemo(() => {
    const map = new Map()
    filteredActivities.forEach((it) => {
      const key = it.facultyEmail || it.facultyName || 'unknown'
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: it.facultyName || 'Faculty Member',
          email: it.facultyEmail || '',
          items: [],
        })
      }
      map.get(key).items.push(it)
    })
    return [...map.values()].map((g) => ({
      ...g,
      topics: groupSubmissionsByTopic(g.items.map(toTopicItem)),
      pendingCount: g.items.filter((it) => it.status === 'SUBMITTED').length,
      approvedCount: g.items.filter((it) => it.status !== 'SUBMITTED').length,
    }))
  }, [filteredActivities])

  const toggleFacultyExpand = (key) => {
    setExpandedFaculty((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const toggleAllFacultyExpand = (expand) => {
    const next = {}
    facultyGroups.forEach((g) => {
      next[g.key] = expand
    })
    setExpandedFaculty(next)
  }

  const toggleNoteEditor = (id) => {
    setOpenNoteIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="space-y-4">
      {/* Clean Coordinator Header Bar */}
      <div className="bg-white border border-[#DCE5F2] rounded-2xl overflow-hidden shadow-xs print:hidden">
        <div className="h-1 bg-gradient-to-r from-[#1E3A8A] via-[#D4A037] to-[#0D9488]" />
        <div className="px-4 py-3.5 sm:px-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={collegeLogo}
              alt="BMSIT Logo"
              className="w-10 h-10 rounded-full object-cover border border-[#D4A037]/50 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-base sm:text-lg font-semibold text-[#0B152B] truncate">
                  Cluster Faculty Activity Report
                </h2>
                {userClusters.length > 1 ? (
                  <select
                    aria-label="Cluster"
                    value={selectedCluster}
                    onChange={(e) => setSelectedCluster(e.target.value)}
                    className="border border-[#D0D5DD] rounded-md px-2 py-0.5 text-xs bg-[#FFFBEB] font-semibold text-[#8F6317] focus:outline-none focus:ring-2 focus:ring-[#C9962C]/40"
                  >
                    {userClusters.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                ) : userClusters.length === 1 ? (
                  <span className="rounded-md bg-[#FFFBEB] px-2 py-0.5 text-xs font-semibold text-[#8F6317]">
                    {userClusters[0]}
                  </span>
                ) : (
                  <span className="rounded-md bg-[#F2F6FC] px-2 py-0.5 text-xs text-[#475569]">
                    No cluster assigned
                  </span>
                )}
              </div>
              <p className="text-xs text-[#475569] mt-0.5 truncate">
                {currentUser?.department?.name || 'Department'} ·{' '}
                {pendingActivities.length > 0 && (
                  <>
                    <strong className="text-[#92400E]">{pendingActivities.length}</strong> pending review ·{' '}
                  </>
                )}
                <strong className="text-[#0B152B]">{contentIncludedCount}</strong> formatted{' '}
                {contentIncludedCount === 1 ? 'activity' : 'activities'} selected
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pendingActivities.length > 0 && (
              <button
                type="button"
                disabled={approvingAll}
                onClick={handleApproveAllPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#ECFDF5] border border-[#ABEFC6] text-[#0F766E] hover:bg-[#D1FADF] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Check size={13} />
                {approvingAll ? 'Approving…' : `Approve Pending (${pendingActivities.length})`}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#D0D5DD] text-[#344054] hover:bg-[#F8FAFD] transition-colors cursor-pointer"
            >
              {showHistory ? 'Hide History' : `History (${previousReports.length})`}
            </button>

            <button
              type="button"
              disabled={includedCount === 0}
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D0D5DD] text-[#0B152B] hover:bg-[#F8FAFD] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Eye size={13} /> Preview
            </button>

            <button
              type="button"
              disabled={contentIncludedCount === 0 || consolidating || Boolean(matchingForwardedReport)}
              title={
                matchingForwardedReport
                  ? 'These exact activities have already been forwarded to Admin'
                  : undefined
              }
              onClick={handleConsolidateCluster}
              className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-50 ${
                consolidatedDraft
                  ? 'border border-[#C9962C] bg-[#FFFBF2] text-[#8F6317] hover:bg-[#FFFBEB]'
                  : 'bg-gradient-to-r from-[#C9962C] to-[#E0B563] hover:brightness-105 text-[#0B152B] shadow-xs'
              }`}
            >
              <Layers size={13} />
              {consolidating
                ? 'Consolidating…'
                : matchingForwardedReport
                ? 'Already Forwarded'
                : consolidatedDraft
                ? 'Re-Consolidate'
                : `Consolidate Report (${contentIncludedCount})`}
            </button>

            {consolidatedDraft && !matchingForwardedReport && (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="inline-flex items-center justify-center gap-1.5 bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold px-4 py-1.5 rounded-lg shadow-xs transition-all cursor-pointer"
              >
                <Send size={13} /> {pendingAdminReport ? 'Update Pending Report' : 'Forward to Admin'}
              </button>
            )}
          </div>
        </div>
        </div>
      </div>

      {/* Already Forwarded Indicator (Prevents Accidental Duplicate Submission) */}
      {matchingForwardedReport && !consolidatedDraft && (
        <div className="bg-[#F0F9F4] border border-[#B7E4CE] rounded-xl px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 size={16} className="text-[#0F766E] shrink-0" />
            <p className="text-xs text-[#0F766E] truncate">
              <strong>{matchingForwardedReport.name}</strong> is already up to date in Admin (
              {matchingForwardedReport.status === 'CONSOLIDATED'
                ? 'Consolidated by Admin'
                : 'Pending Admin Consolidation'}
              ). Edit items or approve new submissions before consolidating again.
            </p>
          </div>
        </div>
      )}

      {/* Consolidated Cluster Report Ready Strip (No duplicate Forward button) */}
      {consolidatedDraft && (
        <div className="bg-[#FFFBF2] border border-[#E6C775] rounded-xl px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <span className="p-1.5 rounded-lg bg-[#F7E9CE] text-[#8F6317] shrink-0">
              <CheckCircle2 size={16} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#0B152B] truncate">
                  {consolidatedDraft.name}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  Consolidated Draft Ready
                </span>
                <span className="text-xs font-medium text-[#475569]">
                  · {consolidatedDraft.curatedItems?.length || 0} formatted entries
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDraftPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D0D5DD] hover:bg-gray-50 text-[#0B152B] text-xs font-semibold cursor-pointer"
            >
              <Eye size={13} /> Preview Consolidated Report
            </button>
            <button
              type="button"
              disabled={deletingDraft}
              onClick={() => handleDeleteDraftReport(consolidatedDraft._id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Trash2 size={13} /> {deletingDraft ? 'Deleting…' : 'Delete Draft'}
            </button>
          </div>
        </div>
      )}

      {/* Previously Forwarded / Draft Reports History */}
      {showHistory && (
        <div className="bg-[#FFFBF2] border border-[#F4DBA3] rounded-xl p-5 space-y-3 print:hidden">
          <h2 className="text-sm font-semibold text-[#0B152B]">Your cluster reports</h2>
          {previousReports.length === 0 ? (
            <p className="text-xs text-gray-500">No consolidated or forwarded reports yet.</p>
          ) : (
            <div className="divide-y divide-gray-200">
              {previousReports.map((r) => (
                <div key={r._id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#0B152B]">{r.name}</div>
                    <div className="text-xs text-[#475569]">
                      Cluster: {r.cluster || 'General'} ·{' '}
                      {r.status === 'DRAFT'
                        ? `Consolidated: ${new Date(r.updatedAt || r.createdAt).toLocaleDateString()}`
                        : `Forwarded: ${new Date(r.forwardedAt || r.createdAt).toLocaleDateString()}`}{' '}
                      · {r.curatedItems?.length || 0} items
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-1 rounded-full ${
                        r.status === 'CONSOLIDATED'
                          ? 'bg-[#ECFDF5] text-[#0F766E]'
                          : r.status === 'DRAFT'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-[#FFFBEB] text-[#8F6317]'
                      }`}
                    >
                      {r.status === 'CONSOLIDATED'
                        ? 'Consolidated by Admin'
                        : r.status === 'DRAFT'
                        ? 'Consolidated Draft'
                        : 'Submitted to Admin'}
                    </span>
                    {r.status === 'DRAFT' && (
                      <button
                        type="button"
                        disabled={deletingDraft}
                        onClick={() => handleDeleteDraftReport(r._id)}
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FULLSCREEN POPUP PREVIEW (Curated / Draft Consolidated) */}
      {(previewOpen || draftPreviewOpen) && (
        <FormattedBmsitReportDocument
          enableReader
          defaultFullscreen
          onClose={() => {
            setPreviewOpen(false)
            setDraftPreviewOpen(false)
          }}
          title={draftPreviewOpen && consolidatedDraft ? consolidatedDraft.name : reportName}
          subtitle={`Cluster: ${selectedCluster || 'All Clusters'} · Prepared by ${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`}
          items={draftPreviewOpen && consolidatedDraft ? (consolidatedDraft.curatedItems || []) : includedActivities}
          readerActions={
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Printer size={13} /> Print
              </button>
              {consolidatedDraft ? (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOpen(false)
                    setDraftPreviewOpen(false)
                    setShowConfirmModal(true)
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#E0B563] text-[#0B152B] text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <Send size={12} /> Forward to Admin
                </button>
              ) : (
                <button
                  type="button"
                  disabled={includedCount === 0 || consolidating}
                  onClick={async () => {
                    await handleConsolidateCluster()
                    setPreviewOpen(false)
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#E0B563] text-[#0B152B] text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Layers size={12} /> Consolidate Cluster Report
                </button>
              )}
            </>
          }
        />
      )}

      {/* MAIN WORKSPACE: All Submitted & Approved Faculty Items with Photos + Actions */}
      <div className="space-y-4 print:hidden">
        {/* Minimal Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-white border border-[#DCE5F2] px-3.5 py-2.5 rounded-xl">
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter Pills */}
            <div className="flex items-center bg-[#F2F6FC] p-0.5 rounded-lg">
              {[
                { key: 'ALL', label: `All (${visibleScopeActivities.length})` },
                { key: 'SUBMITTED', label: `Pending (${visiblePendingCount})` },
                { key: 'APPROVED', label: `Approved (${visibleApprovedCount})` },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStatusFilter(s.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === s.key ? 'bg-white text-[#0B152B] shadow-xs' : 'text-[#475569] hover:text-[#0B152B]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by activity type"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-[#DCE5F2] bg-[#FCFCFD] rounded-lg px-2.5 py-1 text-xs font-medium text-[#344054] focus:outline-none focus:border-[#C9962C] cursor-pointer"
            >
              <option value="ALL">All Types</option>
              <option value="EVENT">Events</option>
              <option value="PUBLICATION">Publications</option>
              <option value="PATENT">Patents</option>
              <option value="ACHIEVEMENT">Achievements</option>
              <option value="NPTEL">NPTEL</option>
            </select>

            {nilCount > 0 && (
              <button
                type="button"
                onClick={() => setHideNil((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  hideNil
                    ? 'border-[#DCE5F2] bg-[#F8F9FB] text-[#475467] hover:bg-gray-100'
                    : 'border-[#C9962C]/50 bg-[#FFFBF2] text-[#8F6317]'
                }`}
                title="Hide or show empty 'NIL' placeholder submissions"
              >
                <EyeOff size={12} />
                {hideNil ? `Hiding ${nilCount} NIL` : `Showing ${nilCount} NIL`}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs">
            {facultyGroups.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    toggleAllFacultyExpand(
                      !facultyGroups.every((g) => expandedFaculty[g.key])
                    )
                  }
                  className="text-[#475467] hover:text-[#0B152B] font-medium cursor-pointer"
                >
                  {facultyGroups.every((g) => expandedFaculty[g.key]) ? 'Collapse All' : 'Expand All'}
                </button>
                <span className="text-gray-300">·</span>
              </>
            )}
            {draftRestored && (
              <>
                <button
                  type="button"
                  onClick={clearCoordDraft}
                  className="text-[#475569] hover:text-[#B91C1C] hover:underline font-medium cursor-pointer"
                >
                  Reset
                </button>
                <span className="text-gray-300">·</span>
              </>
            )}
            <button
              type="button"
              onClick={() => toggleAll(true)}
              className="text-[#8F6317] hover:underline font-semibold cursor-pointer"
            >
              Select All
            </button>
            <span className="text-gray-300">·</span>
            <button
              type="button"
              onClick={() => toggleAll(false)}
              className="text-[#475569] hover:underline font-semibold cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-[#DCE5F2] bg-white p-8 text-center text-sm text-[#475569]">
            Loading faculty submissions…
          </div>
        ) : facultyGroups.length === 0 ? (
          <div className="bg-white border border-dashed border-[#D0D5DD] rounded-xl p-8 sm:p-10 text-center text-[#475569]">
            No activities found for the selected filter.
          </div>
        ) : (
          <div className="space-y-3">
            {facultyGroups.map((group) => {
              const initials =
                group.name
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((s) => s[0].toUpperCase())
                  .join('') || '?'
              const isDeletingGroup = deletingFacultyKey === group.key
              const isConfirmingGroupDelete = confirmDeleteFacultyKey === group.key
              const isExpanded = !!expandedFaculty[group.key]

              return (
                <div
                  key={group.key}
                  className="bg-white border border-[#DCE5F2] rounded-xl overflow-hidden shadow-xs"
                >
                  {/* Collapsible Faculty Header */}
                  <div
                    className={`bg-[#F8F9FB] px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 ${
                      isExpanded ? 'border-b border-[#DCE5F2]' : 'hover:bg-[#F3F5F8] transition-colors'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFacultyExpand(group.key)}
                      className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <span className="w-8 h-8 rounded-full bg-[#0B152B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#0B152B] truncate">{group.name}</h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#0B152B] text-[11px] font-semibold">
                            {group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}
                          </span>
                          {group.pendingCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-semibold">
                              {group.pendingCount} pending
                            </span>
                          )}
                        </div>
                        {group.email && (
                          <p className="text-xs text-[#475569] truncate">{group.email}</p>
                        )}
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {group.pendingCount > 0 && (
                        <button
                          type="button"
                          disabled={approvingAll || isDeletingGroup}
                          onClick={() => handleApproveAllForFaculty(group)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#ABEFC6] text-[#0F766E] text-xs font-semibold hover:bg-[#D1FADF] disabled:opacity-50 cursor-pointer"
                        >
                          <Check size={12} /> Approve All ({group.pendingCount})
                        </button>
                      )}

                      {isConfirmingGroupDelete ? (
                        <div className="flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1 rounded-lg">
                          <span className="text-[11px] font-semibold text-[#B91C1C]">
                            Delete all {group.items.length}?
                          </span>
                          <button
                            type="button"
                            disabled={isDeletingGroup}
                            onClick={() => handleDeleteAllForFaculty(group)}
                            className="px-2.5 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#912018] disabled:opacity-50 cursor-pointer"
                          >
                            {isDeletingGroup ? 'Deleting…' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeletingGroup}
                            onClick={() => setConfirmDeleteFacultyKey(null)}
                            className="px-2 py-1 rounded border border-[#D0D5DD] bg-white text-[11px] text-[#475467] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={approvingAll || deletingFacultyKey !== null}
                          onClick={() => setConfirmDeleteFacultyKey(group.key)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-white text-[#B91C1C] text-xs font-semibold hover:bg-[#FEF2F2] disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 size={12} /> Delete All ({group.items.length})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleFacultyExpand(group.key)}
                        aria-label={isExpanded ? `Collapse ${group.name}` : `Expand ${group.name}`}
                        className="p-1.5 rounded-lg border border-[#DCE5F2] bg-white text-[#475569] hover:text-[#0B152B] cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Topic Sections within this Faculty Card */}
                  {isExpanded && (
                  <div className="divide-y divide-[#DCE5F2]">
                    {group.topics.map((topic) => (
                      <div key={topic.key}>
                        {/* Topic Banner */}
                        <div className="bg-[#FCE8D5]/75 border-l-4 border-l-[#C9962C] px-5 py-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wide text-[#9A4B13]">
                            {topic.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#8F6317] bg-white/85 px-2.5 py-0.5 rounded-full">
                            {topic.items.length} {topic.items.length === 1 ? 'entry' : 'entries'}
                          </span>
                        </div>

                        {/* Items under this Topic */}
                        <div className="divide-y divide-[#EEF0F3]">
                          {topic.items.map((item, idx) => {
                            const isPending = item.status === 'SUBMITTED'
                            const isEditing = editingId === item.id
                            const isBusy =
                              itemActionId === item.id || savingId === item.id || approvingAll || isDeletingGroup
                    const photos = Array.isArray(item.photos) ? item.photos : []
                    const showCustomTitle =
                      item.type !== 'EVENT' || (item.title && !isAutoTitle(item.title))

                    return (
                      <div
                        key={item.id}
                        className={`p-4 sm:p-5 transition-colors ${
                          isPending
                            ? 'bg-[#FFFDF7]'
                            : item.included
                              ? 'bg-white'
                              : 'bg-[#F8FAFD] opacity-70'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          {/* Left Content: Checkbox (when approved) + Numbering (if >1) + Full Description & Photos */}
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            {!isPending && (
                              <button
                                type="button"
                                onClick={() => toggleInclude(item.id)}
                                className="mt-0.5 text-[#94A3B8] hover:text-[#8F6317] transition-colors cursor-pointer shrink-0"
                                title={item.included ? 'Included in Preview (click to exclude)' : 'Excluded from Preview (click to include)'}
                              >
                                {item.included ? (
                                  <CheckSquare size={20} className="text-[#8F6317]" />
                                ) : (
                                  <Square size={20} />
                                )}
                              </button>
                            )}

                            <div className="min-w-0 flex-1 space-y-2.5">
                              {/* Compact Metadata Row */}
                              <div className="flex flex-wrap items-center gap-2">
                                {topic.items.length > 1 && (
                                  <span className="text-xs font-bold text-[#8F6317]">{idx + 1}.</span>
                                )}
                                {item.date && (
                                  <span className="text-xs text-[#475569]">
                                    {new Date(item.date).toLocaleDateString()}
                                  </span>
                                )}
                                {isPending && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-semibold">
                                    Pending Review
                                  </span>
                                )}
                              </div>

                              {/* Content or Inline Edit Form */}
                              {isEditing ? (
                                <div className="bg-[#F8FAFD] border border-[#C9962C]/50 rounded-lg p-3.5 space-y-3">
                                  {item.type === 'EVENT' && (
                                    <>
                                      {!isAutoTitle(item.eventName || item.title) && (
                                        <label className="block text-xs font-medium text-[#344054]">
                                          Event Title
                                          <input
                                            type="text"
                                            value={editDraft.eventName || ''}
                                            onChange={(e) =>
                                              setEditDraft((p) => ({ ...p, eventName: e.target.value }))
                                            }
                                            className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                          />
                                        </label>
                                      )}
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Description
                                        <textarea
                                          rows={4}
                                          value={editDraft.description || ''}
                                          onChange={(e) =>
                                            setEditDraft((p) => ({ ...p, description: e.target.value }))
                                          }
                                          className="mt-1 w-full px-3 py-2 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Description after photos (optional)
                                        <textarea
                                          rows={2}
                                          value={editDraft.descriptionAfter || ''}
                                          onChange={(e) =>
                                            setEditDraft((p) => ({ ...p, descriptionAfter: e.target.value }))
                                          }
                                          className="mt-1 w-full px-3 py-2 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                    </>
                                  )}

                                  {item.type === 'ACHIEVEMENT' && (
                                    <>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Title
                                        <input
                                          type="text"
                                          value={editDraft.title || ''}
                                          onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                          className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Description
                                        <textarea
                                          rows={3}
                                          value={editDraft.description || ''}
                                          onChange={(e) =>
                                            setEditDraft((p) => ({ ...p, description: e.target.value }))
                                          }
                                          className="mt-1 w-full px-3 py-2 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                    </>
                                  )}

                                  {item.type === 'PUBLICATION' && (
                                    <>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Publication Title
                                        <input
                                          type="text"
                                          value={editDraft.title || ''}
                                          onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                          className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Venue / Journal
                                        <input
                                          type="text"
                                          value={editDraft.venueName || ''}
                                          onChange={(e) =>
                                            setEditDraft((p) => ({ ...p, venueName: e.target.value }))
                                          }
                                          className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                    </>
                                  )}

                                  {item.type === 'PATENT' && (
                                    <>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Patent Title
                                        <input
                                          type="text"
                                          value={editDraft.title || ''}
                                          onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                          className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Granting Authority
                                        <input
                                          type="text"
                                          value={editDraft.grantingAuthority || ''}
                                          onChange={(e) =>
                                            setEditDraft((p) => ({ ...p, grantingAuthority: e.target.value }))
                                          }
                                          className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                    </>
                                  )}

                                  {item.type === 'NPTEL' && (
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Course Name
                                      <input
                                        type="text"
                                        value={editDraft.title || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                        className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                  )}

                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      disabled={savingId === item.id}
                                      onClick={() => handleSaveEdit(item)}
                                      className="px-3.5 py-1.5 rounded-md bg-[#0B152B] text-white text-xs font-semibold hover:bg-[#1E3A8A] disabled:opacity-50 cursor-pointer"
                                    >
                                      {savingId === item.id ? 'Saving…' : 'Save Changes'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingId(null)
                                        setEditDraft({})
                                      }}
                                      className="px-3.5 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-xs font-medium text-[#475467] hover:bg-gray-50 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  {showCustomTitle && (
                                    <h3 className="text-sm font-semibold text-[#0B152B]">{item.title}</h3>
                                  )}

                                  {item.description && (
                                    <p className="text-sm text-[#334155] whitespace-pre-line leading-relaxed">
                                      {item.description}
                                    </p>
                                  )}

                                  {/* Full Photo Gallery as sent by faculty */}
                                  {photos.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-2xl pt-1">
                                      {photos.map((photo, pIdx) => {
                                        const src = photoSrc(photo.url || photo)
                                        return (
                                          <a
                                            key={pIdx}
                                            href={src}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="block border border-[#DCE5F2] rounded-lg overflow-hidden bg-gray-50 hover:opacity-95"
                                          >
                                            <img
                                              src={src}
                                              alt={photo.caption || `Photo ${pIdx + 1}`}
                                              className="w-full h-32 object-cover block"
                                            />
                                            {photo.caption && (
                                              <span className="block px-2 py-1 text-[11px] text-[#475467] text-center truncate bg-[#F2F6FC] border-t border-[#DCE5F2]">
                                                {photo.caption}
                                              </span>
                                            )}
                                          </a>
                                        )
                                      })}
                                    </div>
                                  )}

                                  {item.descriptionAfter && (
                                    <p className="text-sm text-[#334155] whitespace-pre-line leading-relaxed">
                                      {item.descriptionAfter}
                                    </p>
                                  )}

                                  {item.certificateUrl && (
                                    <div>
                                      <a
                                        href={item.certificateUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs text-[#8F6317] hover:underline font-semibold inline-flex items-center gap-1"
                                      >
                                        <Eye size={12} /> View Certificate / Attached Paper
                                      </a>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          {/* Right Side: Compact Action Toolbar + Optional On-Demand Note */}
                          <div className="shrink-0 space-y-2 lg:max-w-xs">
                            {!isPending && (openNoteIds[item.id] || item.coordinatorRemarks) && (
                              <div className="w-full sm:w-64">
                                {openNoteIds[item.id] ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id={`coord-note-${item.id}`}
                                      type="text"
                                      value={item.coordinatorRemarks || ''}
                                      onChange={(e) => updateRemarks(item.id, e.target.value)}
                                      placeholder="Highlight / spotlight note…"
                                      className="flex-1 border border-[#D0D5DD] rounded-md px-2.5 py-1 text-xs focus:outline-none focus:border-[#C9962C]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => toggleNoteEditor(item.id)}
                                      className="px-2 py-1 text-[11px] text-[#475467] hover:text-[#0B152B] font-medium cursor-pointer"
                                    >
                                      Done
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => toggleNoteEditor(item.id)}
                                    className="text-left text-[11px] text-[#8F6317] bg-[#FFFBF2] border border-[#F4DBA3] rounded-md px-2.5 py-1 hover:bg-[#FEF3C7] cursor-pointer"
                                  >
                                    Note: {item.coordinatorRemarks}
                                  </button>
                                )}
                              </div>
                            )}

                            {sendBackId === item.id ? (
                              <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] space-y-2">
                                <textarea
                                  rows={2}
                                  value={sendBackNote}
                                  onChange={(e) => setSendBackNote(e.target.value)}
                                  placeholder="Tell the faculty member what to revise..."
                                  className="w-full px-2.5 py-1.5 rounded border border-[#FECACA] bg-white text-xs focus:outline-none focus:border-[#B91C1C]"
                                />
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleSendBackItem(item)}
                                    className="px-2.5 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#912018] disabled:opacity-50 cursor-pointer"
                                  >
                                    {itemActionId === item.id ? 'Sending…' : 'Confirm Resend'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSendBackId(null)
                                      setSendBackNote('')
                                    }}
                                    className="px-2.5 py-1 rounded border border-[#D0D5DD] bg-white text-[11px] text-[#475467] hover:bg-gray-50 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : confirmDeleteId === item.id ? (
                              <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#B91C1C]">
                                  Delete permanently?
                                </span>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleDeleteItem(item)}
                                    className="px-2.5 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#912018] disabled:opacity-50 cursor-pointer"
                                  >
                                    {itemActionId === item.id ? 'Deleting…' : 'Delete'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded border border-[#D0D5DD] bg-white text-[11px] text-[#475467] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              !isEditing && (
                                <div className="flex flex-wrap items-center lg:justify-end gap-1.5">
                                  {isPending && serviceForType(item.type).approve && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleApproveItem(item)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B152B] text-white text-[11px] font-semibold hover:bg-[#1E3A8A] disabled:opacity-50 cursor-pointer"
                                    >
                                      <Check size={11} />
                                      {itemActionId === item.id ? 'Approving…' : 'Approve'}
                                    </button>
                                  )}
                                  {!isPending && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => toggleNoteEditor(item.id)}
                                      title="Add or edit coordinator note in preview"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D0D5DD] bg-white text-[11px] font-semibold text-[#475467] hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                                    >
                                      <StickyNote size={11} /> Note
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => startEdit(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D0D5DD] bg-white text-[11px] font-semibold text-[#344054] hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                                  >
                                    <Pencil size={11} /> Edit
                                  </button>
                                  {item.type !== 'NPTEL' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => {
                                        setConfirmDeleteId(null)
                                        setSendBackId(item.id)
                                        setSendBackNote('')
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FECACA] bg-white text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50 cursor-pointer"
                                    >
                                      <RotateCcw size={11} /> Resend
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setSendBackId(null)
                                      setConfirmDeleteId(item.id)
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FECACA] bg-white text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50 cursor-pointer"
                                  >
                                    <Trash2 size={11} /> Delete
                                  </button>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                        </div>
                      </div>
                    ))}
                  </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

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
              <h2 id="forward-cluster-report-title" className="text-lg font-semibold text-[#0B152B]">
                Forward cluster report to Admin
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                You are forwarding your consolidated cluster report with{' '}
                <strong className="text-[#0B152B]">
                  {consolidatedDraft?.curatedItems?.length ?? includedCount} formatted activities
                </strong>{' '}
                to Admin for final institutional consolidation.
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
                  className="px-4 py-2.5 text-sm font-semibold text-[#475467] hover:bg-[#F2F6FC] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forwarding}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B152B] hover:bg-[#1E3A8A] rounded-lg transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#C9962C] focus:ring-offset-2"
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
