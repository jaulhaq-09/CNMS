import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Edit3,
  FileSpreadsheet,
  Layers,
  MessageSquare,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import usePermissions from '../../hooks/usePermissions'
import { SCOPE_LEVEL } from '../../config/permissions'
import { compareSubmissionOrder, groupSubmissionsByTopic } from '../../config/reportWizardSteps'
import eventService from '../../services/eventService'
import publicationService from '../../services/publicationService'
import patentService from '../../services/patentService'
import facultyAchievementService from '../../services/facultyAchievementService'
import reportService from '../../services/reportService'
import ActivityRevisionModal from '../events/ActivityRevisionModal'
import { formatDate } from '../../utils/date'

const CATEGORY_LABELS = {
  MOU: 'MoU',
  STUDENT_ACHIEVEMENT: 'Student Achievement',
  PROFESSIONAL_ACTIVITY: 'Professional Activity',
  WORKSHOP_ORGANIZED: 'Workshop / Event',
  INDUSTRIAL_VISIT: 'Industrial Visit',
  FACULTY_AWARD: 'Faculty Award',
  RESOURCE_PERSON: 'Resource Person',
  FDP_ORGANIZED: 'FDP Organized',
  COLLABORATIVE_RESEARCH: 'Collaborative Research',
  BICEP_ACTIVITY: 'BICEP Activity',
  ALUMNI_INTERACTION: 'Alumni Interaction',
  CLUB_ACTIVITY: 'Club Activity',
  NSS: 'NSS',
  NCC: 'NCC',
  SPORTS: 'Sports',
  PLACEMENT_ACTIVITY: 'Placement Activity',
  HEC_EVENT: 'HEC Event',
  EVENTS_CONDUCTED: 'Event Conducted',
  OTHER: 'Other',
}

const serviceFor = (itemType) =>
  itemType === 'publication'
    ? publicationService
    : itemType === 'achievement'
      ? facultyAchievementService
      : itemType === 'patent'
        ? patentService
        : eventService

const photoSrc = (url) => {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
  return `${base}${url}`
}

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('') || '?'

function posterOf(item) {
  const p = item.createdBy && typeof item.createdBy === 'object' ? item.createdBy : item.submittedBy
  if (p && typeof p === 'object') {
    const name = `${p.firstName || ''} ${p.lastName || ''}`.trim()
    return { key: String(p._id || p.id || name || 'unknown'), name: name || item.organizerName || 'Unknown' }
  }
  if (typeof p === 'string' && p) return { key: p, name: item.organizerName || 'Unknown' }
  return { key: 'unknown', name: item.organizerName || 'Unknown' }
}

const isAutoTitle = (name = '') => /\s-\s\d{4}-\d{2}-\d{2}$/.test(String(name).trim())

function latestRejectionFeedback(item) {
  if (Array.isArray(item.approvalHistory)) {
    const list = item.approvalHistory.filter((h) => h.action === 'REJECTED' || h.feedback)
    if (list.length > 0) return list[list.length - 1].feedback || ''
  }
  return item.feedback || ''
}

export default function LoginSubmissionsPopup() {
  const navigate = useNavigate()
  const { user, role, scope, canAccessScope } = usePermissions()
  const userId = user?._id || user?.id
  const isCoordinator = role === 'COORDINATOR'
  const isAdmin = role === 'SUPER_ADMIN'
  const isFaculty = role === 'FACULTY'

  const [open, setOpen] = useState(false)
  const [pendingItems, setPendingItems] = useState([])
  const [returnedItems, setReturnedItems] = useState([])
  const [revisingItem, setRevisingItem] = useState(null)
  const [expandedKeys, setExpandedKeys] = useState({})
  const [coordReports, setCoordReports] = useState([])

  const [editingId, setEditingId] = useState(null)
  const [editDraft, setEditDraft] = useState({})
  const [savingId, setSavingId] = useState(null)

  const [rejectingId, setRejectingId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [actioningId, setActioningId] = useState(null)
  const [bulkKey, setBulkKey] = useState(null)
  const [confirmDeleteGroupKey, setConfirmDeleteGroupKey] = useState(null)

  useEffect(() => {
    if (!userId || (!isCoordinator && !isAdmin && !isFaculty)) return undefined

    const dismissKey = `cnms_login_popup_dismissed_${userId}`
    try {
      if (sessionStorage.getItem(dismissKey) === '1') return undefined
    } catch {
      /* ignore */
    }

    let cancelled = false

    async function loadFacultyReturned() {
      try {
        const [eventsRes, pubsRes, achievementsRes, patentsRes] = await Promise.all([
          eventService.getAll({ status: 'REJECTED' }, 1, 100),
          publicationService.getAll({ status: 'REJECTED' }, 1, 100),
          facultyAchievementService.getAll({ status: 'REJECTED' }, 1, 100),
          patentService.getAll({ status: 'REJECTED' }, 1, 100),
        ])

        if (cancelled) return

        const currentId = String(userId)
        const mine = [
          ...(Array.isArray(eventsRes?.data) ? eventsRes.data : []).map((e) => ({ ...e, itemType: 'event' })),
          ...(Array.isArray(pubsRes?.data) ? pubsRes.data : []).map((p) => ({ ...p, itemType: 'publication' })),
          ...(Array.isArray(achievementsRes?.data) ? achievementsRes.data : []).map((a) => ({ ...a, itemType: 'achievement' })),
          ...(Array.isArray(patentsRes?.data) ? patentsRes.data : []).map((p) => ({ ...p, itemType: 'patent' })),
        ]
          .filter((item) => {
            const ownerId = item.createdBy?._id || item.createdBy || item.submittedBy?._id || item.submittedBy
            return String(ownerId || '') === currentId
          })
          .sort(compareSubmissionOrder)

        if (mine.length === 0) return

        setReturnedItems(mine)
        setOpen(true)
      } catch {
        /* non-fatal */
      }
    }

    async function loadCoordinatorPending() {
      try {
        const filters = { status: 'SUBMITTED' }
        const level = SCOPE_LEVEL[role]
        if (level === 'DEPARTMENT' || level === 'CLUSTER') {
          const deptId = scope.departmentId?._id || scope.departmentId
          if (deptId) filters.department = deptId
        }

        const [eventsRes, pubsRes, achievementsRes, patentsRes] = await Promise.all([
          eventService.getAll(filters, 1, 100),
          publicationService.getAll(filters, 1, 100),
          facultyAchievementService.getAll(filters, 1, 100),
          patentService.getAll(filters, 1, 100),
        ])

        if (cancelled) return

        const combined = [
          ...(Array.isArray(eventsRes?.data) ? eventsRes.data : []).map((e) => ({ ...e, itemType: 'event' })),
          ...(Array.isArray(pubsRes?.data) ? pubsRes.data : []).map((p) => ({ ...p, itemType: 'publication' })),
          ...(Array.isArray(achievementsRes?.data) ? achievementsRes.data : []).map((a) => ({ ...a, itemType: 'achievement' })),
          ...(Array.isArray(patentsRes?.data) ? patentsRes.data : []).map((p) => ({ ...p, itemType: 'patent' })),
        ]
          .filter((item) =>
            canAccessScope({
              departmentId: item.department?._id || item.department,
              clusterId: item.cluster,
              sectionId: item.section,
            })
          )
          .sort(compareSubmissionOrder)

        if (combined.length === 0) return

        const defaultExpanded = {}
        combined.forEach((it) => {
          const who = posterOf(it)
          if (Object.keys(defaultExpanded).length < 2) {
            defaultExpanded[who.key] = true
          }
        })

        setPendingItems(combined)
        setExpandedKeys(defaultExpanded)
        setOpen(true)
      } catch {
        /* non-fatal */
      }
    }

    async function loadAdminPending() {
      try {
        const res = await reportService.getCoordinatorReports()
        if (cancelled) return
        const pending = (res?.data || []).filter((r) => r.status === 'SUBMITTED_TO_ADMIN')
        if (pending.length === 0) return
        setCoordReports(pending)
        setOpen(true)
      } catch {
        /* non-fatal */
      }
    }

    if (isCoordinator) loadCoordinatorPending()
    else if (isAdmin) loadAdminPending()
    else if (isFaculty) loadFacultyReturned()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, role])

  const facultyGroups = useMemo(() => {
    const map = new Map()
    pendingItems.forEach((item) => {
      const who = posterOf(item)
      if (!map.has(who.key)) {
        map.set(who.key, {
          key: who.key,
          name: who.name,
          items: [],
          clusters: new Set(),
          sections: new Set(),
        })
      }
      const g = map.get(who.key)
      g.items.push(item)
      if (item.cluster) g.clusters.add(item.cluster)
      if (item.section) g.sections.add(item.section)
    })
    return [...map.values()]
      .map((g) => ({
        ...g,
        items: [...g.items].sort(compareSubmissionOrder),
        clusters: [...g.clusters],
        sections: [...g.sections],
      }))
      .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name))
  }, [pendingItems])

  const dismiss = () => {
    setOpen(false)
    setEditingId(null)
    setRejectingId(null)
    setFeedback('')
    if (userId) {
      try {
        sessionStorage.setItem(`cnms_login_popup_dismissed_${userId}`, '1')
      } catch {
        /* ignore */
      }
    }
  }

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userId])

  const notifyDashboardRefresh = () => {
    window.dispatchEvent(new Event('cnms:submissions-updated'))
  }

  const removeItemFromList = (id) => {
    setPendingItems((prev) => {
      const next = prev.filter((item) => (item.id || item._id) !== id)
      if (next.length === 0) dismiss()
      return next
    })
  }

  const startEdit = (item) => {
    const id = item.id || item._id
    setRejectingId(null)
    setFeedback('')
    setEditingId(id)
    if (item.itemType === 'event') {
      setEditDraft({
        eventName: item.eventName || '',
        description: item.description || '',
        descriptionAfter: item.descriptionAfter || '',
      })
    } else if (item.itemType === 'achievement') {
      setEditDraft({
        title: item.title || '',
        description: item.description || '',
      })
    } else if (item.itemType === 'publication') {
      setEditDraft({
        title: item.title || '',
        venueName: item.venueName || '',
      })
    } else if (item.itemType === 'patent') {
      setEditDraft({
        title: item.title || '',
        grantingAuthority: item.grantingAuthority || '',
      })
    }
  }

  const handleSaveEdit = async (item) => {
    const id = item.id || item._id
    if (item.itemType === 'event' && !String(editDraft.description || '').trim()) {
      toast.error('Description cannot be empty.')
      return
    }
    if (item.itemType === 'achievement' && (!String(editDraft.title || '').trim() || !String(editDraft.description || '').trim())) {
      toast.error('Title and description are required.')
      return
    }
    if ((item.itemType === 'publication' || item.itemType === 'patent') && !String(editDraft.title || '').trim()) {
      toast.error('Title is required.')
      return
    }

    setSavingId(id)
    try {
      const res = await serviceFor(item.itemType).update(id, editDraft)
      const updated = res?.data || editDraft
      setPendingItems((prev) =>
        prev.map((it) => ((it.id || it._id) === id ? { ...it, ...updated, ...editDraft } : it))
      )
      setEditingId(null)
      setEditDraft({})
      toast.success('Changes saved.')
      notifyDashboardRefresh()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save changes.')
    } finally {
      setSavingId(null)
    }
  }

  const handleApprove = async (item) => {
    const id = item.id || item._id
    setActioningId(id)
    try {
      await serviceFor(item.itemType).approve(id)
      toast.success('Accepted and approved.')
      removeItemFromList(id)
      notifyDashboardRefresh()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not approve this item.')
    } finally {
      setActioningId(null)
    }
  }

  const handleSendBack = async (item) => {
    const id = item.id || item._id
    if (!feedback.trim()) {
      toast.error('Please enter comments telling the faculty what to revise.')
      return
    }
    setActioningId(id)
    try {
      await serviceFor(item.itemType).reject(id, feedback.trim())
      toast.success('Sent back to faculty with comments.')
      setRejectingId(null)
      setFeedback('')
      removeItemFromList(id)
      notifyDashboardRefresh()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send back this item.')
    } finally {
      setActioningId(null)
    }
  }

  const handleApproveAll = async (group) => {
    setBulkKey(group.key)
    let done = 0
    let failed = 0
    const approvedIds = new Set()

    for (const item of group.items) {
      const id = item.id || item._id
      try {
        await serviceFor(item.itemType).approve(id)
        approvedIds.add(id)
        done += 1
      } catch {
        failed += 1
      }
    }

    setPendingItems((prev) => {
      const next = prev.filter((it) => !approvedIds.has(it.id || it._id))
      if (next.length === 0) dismiss()
      return next
    })
    setBulkKey(null)
    notifyDashboardRefresh()

    if (done > 0) toast.success(`Approved ${done} item(s) from ${group.name}.`)
    if (failed > 0) toast.error(`${failed} item(s) could not be approved.`)
  }

  const handleDeleteAll = async (group) => {
    setBulkKey(`delete:${group.key}`)
    setConfirmDeleteGroupKey(null)
    const deletedIds = new Set()
    let done = 0
    let failed = 0

    for (const item of group.items) {
      const id = item.id || item._id
      try {
        await serviceFor(item.itemType).delete(id)
        deletedIds.add(id)
        done++
      } catch {
        failed++
      }
    }

    setPendingItems((prev) => {
      const next = prev.filter((it) => !deletedIds.has(it.id || it._id))
      if (next.length === 0) dismiss()
      return next
    })
    setBulkKey(null)
    notifyDashboardRefresh()

    if (done > 0) toast.success(`Deleted ${done} item(s) from ${group.name}.`)
    if (failed > 0) toast.error(`${failed} item(s) could not be deleted.`)
  }

  if (!open) return null

  const totalFacultyItems = pendingItems.length
  const totalAdminActivities = coordReports.reduce((n, r) => n + (r.curatedItems?.length || 0), 0)

  const toggleGroup = (k) => {
    setExpandedKeys((prev) => ({ ...prev, [k]: !prev[k] }))
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101828]/55 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-submissions-popup-title"
    >
      <div className="absolute inset-0" onClick={dismiss} />

      <div className="relative z-10 w-full max-w-4xl max-h-[88vh] bg-white rounded-2xl shadow-2xl border border-[#DCE5F2] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B152B] via-[#1F1938] to-[#132651] px-6 py-4 text-white flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#C9962C]/20 border border-[#C9962C]/40 flex items-center justify-center text-[#E0B563] shrink-0 mt-0.5">
              {isCoordinator ? (
                <ClipboardCheck size={20} />
              ) : isFaculty ? (
                <AlertCircle size={20} />
              ) : (
                <FileSpreadsheet size={20} />
              )}
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#E0B563] font-semibold">
                {isCoordinator
                  ? 'Coordinator Review Queue'
                  : isFaculty
                    ? 'Action Required · Coordinator Feedback'
                    : 'Admin Consolidation Queue'}
              </p>
              <h2 id="login-submissions-popup-title" className="font-serif text-lg sm:text-xl font-semibold mt-0.5">
                {isCoordinator
                  ? 'New Faculty Submissions Waiting for Review'
                  : isFaculty
                    ? 'Submissions Returned for Revision'
                    : 'Cluster Reports Submitted by Coordinators'}
              </h2>
              <p className="text-xs text-white/70 mt-0.5">
                {isCoordinator
                  ? `${totalFacultyItems} pending submission${totalFacultyItems === 1 ? '' : 's'} across ${facultyGroups.length} faculty member${facultyGroups.length === 1 ? '' : 's'} (in order from start to end)`
                  : isFaculty
                    ? `${returnedItems.length} item${returnedItems.length === 1 ? '' : 's'} sent back by your coordinator with correction notes`
                    : `${coordReports.length} coordinator report${coordReports.length === 1 ? '' : 's'} (${totalAdminActivities} verified activities) ready to preview & consolidate`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close popup"
            className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8F9FB]">
          {isCoordinator &&
            facultyGroups.map((group) => {
              const isOpen = !!expandedKeys[group.key]
              const where = [group.clusters.join(', '), group.sections.join(', ')].filter(Boolean).join(' · ')
              return (
                <div
                  key={group.key}
                  className="bg-white border border-[#DCE5F2] rounded-xl overflow-hidden shadow-sm"
                >
                  <div className="px-4 py-3 flex flex-wrap items-center gap-3 bg-white">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span className="text-[#475569] shrink-0">
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-[#0B152B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {initials(group.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0B152B] truncate">{group.name}</p>
                        <p className="text-xs text-[#475569] truncate">{where || 'Department submission'}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFFBEB] text-[#8F6317] text-xs font-semibold shrink-0">
                        {group.items.length} item{group.items.length === 1 ? '' : 's'}
                      </span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={bulkKey !== null || actioningId !== null}
                        onClick={() => handleApproveAll(group)}
                        className="px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#b88625] text-[#0B152B] text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        {bulkKey === group.key ? 'Approving…' : `Approve All (${group.items.length})`}
                      </button>
                      {confirmDeleteGroupKey === group.key ? (
                        <>
                          <button
                            type="button"
                            disabled={bulkKey !== null || actioningId !== null}
                            onClick={() => handleDeleteAll(group)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            {bulkKey === `delete:${group.key}` ? 'Deleting…' : 'Confirm Delete All'}
                          </button>
                          <button
                            type="button"
                            disabled={bulkKey !== null}
                            onClick={() => setConfirmDeleteGroupKey(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={bulkKey !== null || actioningId !== null}
                          onClick={() => setConfirmDeleteGroupKey(group.key)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 size={12} /> Delete All ({group.items.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          dismiss()
                          navigate('/approvals', { state: { openKey: group.key } })
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Full View <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-[#DCE5F2] divide-y divide-[#DCE5F2] bg-[#FCFCFD]">
                      {groupSubmissionsByTopic(group.items).map((topic) => (
                        <div key={topic.key}>
                          <div className="bg-[#FCE8D5]/75 border-l-4 border-l-[#C9962C] px-5 py-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-[#9A4B13]">
                              {topic.label}
                            </span>
                            <span className="text-[11px] font-semibold text-[#8F6317] bg-white/80 px-2 py-0.5 rounded-full">
                              {topic.items.length} {topic.items.length === 1 ? 'entry' : 'entries'}
                            </span>
                          </div>
                          <ul className="divide-y divide-[#EEF0F3]">
                            {topic.items.map((item, idx) => {
                              const id = item.id || item._id
                              const isEditing = editingId === id
                              const isRejecting = rejectingId === id
                              const isBusy = actioningId === id || savingId === id || bulkKey !== null
                              const itemDate =
                                item.eventDate || item.achievementDate || item.filingDate || item.createdAt
                              const photos = Array.isArray(item.photos) ? item.photos : []
                              const showCustomTitle =
                                item.itemType === 'event' && item.eventName && !isAutoTitle(item.eventName)

                              return (
                                <li key={id} className="px-5 py-4 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {topic.items.length > 1 && (
                                        <span className="text-xs font-bold text-[#8F6317]">{idx + 1}.</span>
                                      )}
                                      {itemDate && (
                                        <span className="text-xs text-[#475569]">{formatDate(itemDate)}</span>
                                      )}
                                    </div>

                                    <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11px] font-medium">
                                      Submitted
                                    </span>
                                  </div>

                            {/* Content or Inline Edit Form */}
                            {isEditing ? (
                              <div className="bg-white border border-[#C9962C]/50 rounded-lg p-3.5 space-y-3">
                                {item.itemType === 'event' && (
                                  <>
                                    {showCustomTitle && (
                                      <label className="block text-xs font-medium text-[#344054]">
                                        Event Title
                                        <input
                                          type="text"
                                          value={editDraft.eventName || ''}
                                          onChange={(e) => setEditDraft((p) => ({ ...p, eventName: e.target.value }))}
                                          className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                        />
                                      </label>
                                    )}
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Description
                                      <textarea
                                        rows={4}
                                        value={editDraft.description || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, description: e.target.value }))}
                                        className="mt-1 w-full px-3 py-2 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Description after photos (optional)
                                      <textarea
                                        rows={2}
                                        value={editDraft.descriptionAfter || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, descriptionAfter: e.target.value }))}
                                        className="mt-1 w-full px-3 py-2 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                  </>
                                )}

                                {item.itemType === 'achievement' && (
                                  <>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Title
                                      <input
                                        type="text"
                                        value={editDraft.title || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                        className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Description
                                      <textarea
                                        rows={3}
                                        value={editDraft.description || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, description: e.target.value }))}
                                        className="mt-1 w-full px-3 py-2 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                  </>
                                )}

                                {item.itemType === 'publication' && (
                                  <>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Publication Title
                                      <input
                                        type="text"
                                        value={editDraft.title || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                        className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Venue / Journal
                                      <input
                                        type="text"
                                        value={editDraft.venueName || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, venueName: e.target.value }))}
                                        className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                  </>
                                )}

                                {item.itemType === 'patent' && (
                                  <>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Patent Title
                                      <input
                                        type="text"
                                        value={editDraft.title || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                                        className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                    <label className="block text-xs font-medium text-[#344054]">
                                      Granting Authority
                                      <input
                                        type="text"
                                        value={editDraft.grantingAuthority || ''}
                                        onChange={(e) => setEditDraft((p) => ({ ...p, grantingAuthority: e.target.value }))}
                                        className="mt-1 w-full px-3 py-1.5 rounded-md border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#C9962C]"
                                      />
                                    </label>
                                  </>
                                )}

                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={savingId === id}
                                    onClick={() => handleSaveEdit(item)}
                                    className="px-3.5 py-1.5 rounded-md bg-[#0B152B] text-white text-xs font-semibold hover:bg-[#1E3A8A] disabled:opacity-50"
                                  >
                                    {savingId === id ? 'Saving…' : 'Save Changes'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingId(null)
                                      setEditDraft({})
                                    }}
                                    className="px-3.5 py-1.5 rounded-md border border-[#D0D5DD] text-xs font-medium text-[#475467] hover:bg-gray-50"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {item.itemType === 'publication' ? (
                                  <div>
                                    <p className="text-sm font-semibold text-[#0B152B]">{item.title}</p>
                                    <p className="text-xs text-[#475569] mt-0.5">
                                      {item.publicationType} · {item.venueName}
                                      {item.authors?.length ? ` · Authors: ${item.authors.join(', ')}` : ''}
                                    </p>
                                  </div>
                                ) : item.itemType === 'patent' ? (
                                  <div>
                                    <p className="text-sm font-semibold text-[#0B152B]">{item.title}</p>
                                    <p className="text-xs text-[#475569] mt-0.5">
                                      {item.grantStatus} · {item.grantingAuthority}
                                      {item.inventors?.length ? ` · Inventors: ${item.inventors.join(', ')}` : ''}
                                    </p>
                                  </div>
                                ) : item.itemType === 'achievement' ? (
                                  <div>
                                    <p className="text-sm font-semibold text-[#0B152B]">{item.title}</p>
                                    <p className="text-sm text-[#334155] mt-1 whitespace-pre-line">{item.description}</p>
                                  </div>
                                ) : (
                                  <>
                                    {showCustomTitle && (
                                      <p className="text-sm font-semibold text-[#0B152B]">{item.eventName}</p>
                                    )}
                                    <p className="text-sm text-[#334155] whitespace-pre-line">{item.description}</p>
                                    {photos.length > 0 && (
                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-xl">
                                        {photos.map((photo, pIdx) => {
                                          const src = photoSrc(photo.url || photo)
                                          return (
                                            <a key={pIdx} href={src} target="_blank" rel="noreferrer">
                                              <img
                                                src={src}
                                                alt={`Photo ${pIdx + 1}`}
                                                className="w-full h-28 object-cover rounded-md border border-[#DCE5F2] hover:opacity-90"
                                              />
                                            </a>
                                          )
                                        })}
                                      </div>
                                    )}
                                    {item.descriptionAfter && (
                                      <p className="text-sm text-[#334155] whitespace-pre-line">{item.descriptionAfter}</p>
                                    )}
                                  </>
                                )}
                              </div>
                            )}

                            {/* Send Back Form or Item Action Buttons */}
                            {isRejecting ? (
                              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg space-y-2">
                                <p className="text-xs font-semibold text-[#B91C1C]">
                                  Send back to faculty with correction instructions:
                                </p>
                                <textarea
                                  rows={2}
                                  value={feedback}
                                  onChange={(e) => setFeedback(e.target.value)}
                                  placeholder="Tell the faculty member what needs to be revised..."
                                  className="w-full px-3 py-2 rounded-md border border-[#FECACA] bg-white text-sm focus:outline-none focus:border-[#B91C1C]"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleSendBack(item)}
                                    className="px-3.5 py-1.5 rounded-md bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#912018] disabled:opacity-50"
                                  >
                                    {actioningId === id ? 'Sending back…' : 'Send Back with Comment'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingId(null)
                                      setFeedback('')
                                    }}
                                    className="px-3.5 py-1.5 rounded-md border border-[#DCE5F2] text-xs text-[#475569] hover:bg-white"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              !isEditing && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleApprove(item)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0B152B] text-white text-xs font-semibold hover:bg-[#1E3A8A] disabled:opacity-50 cursor-pointer"
                                  >
                                    <Check size={12} />
                                    {actioningId === id ? 'Accepting…' : 'Accept (Approve)'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => startEdit(item)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#D0D5DD] bg-white text-[#344054] text-xs font-semibold hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                                  >
                                    <Pencil size={12} /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setEditingId(null)
                                      setRejectingId(id)
                                      setFeedback('')
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#FECACA] bg-white text-[#B91C1C] text-xs font-semibold hover:bg-[#FEF2F2] disabled:opacity-50 cursor-pointer"
                                  >
                                    <RotateCcw size={12} /> Send Back
                                  </button>
                                </div>
                              )
                            )}
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}

          {isFaculty && (
            <div className="bg-white border border-[#DCE5F2] rounded-xl overflow-hidden shadow-sm divide-y divide-[#DCE5F2]">
              {groupSubmissionsByTopic(returnedItems).map((topic) => (
                <div key={topic.key}>
                  <div className="bg-[#FCE8D5]/75 border-l-4 border-l-[#C9962C] px-5 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#9A4B13]">
                      {topic.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#8F6317] bg-white/80 px-2 py-0.5 rounded-full">
                      {topic.items.length} {topic.items.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                  <ul className="divide-y divide-[#EEF0F3]">
                    {topic.items.map((item, idx) => {
                      const id = item.id || item._id
                      const note = latestRejectionFeedback(item)
                      const itemDate = item.eventDate || item.achievementDate || item.filingDate || item.createdAt
                      const photos = Array.isArray(item.photos) ? item.photos : []
                      const showCustomTitle =
                        item.itemType === 'event' && item.eventName && !isAutoTitle(item.eventName)

                      return (
                        <li key={id} className="px-5 py-4 space-y-3 bg-[#FEF2F2]/25">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {topic.items.length > 1 && (
                                <span className="text-xs font-bold text-[#8F6317]">{idx + 1}.</span>
                              )}
                              {itemDate && (
                                <span className="text-xs text-[#475569]">{formatDate(itemDate)}</span>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[11px] font-semibold">
                              Changes Requested
                            </span>
                          </div>

                          <div className="space-y-2">
                            {item.itemType === 'publication' || item.itemType === 'patent' ? (
                              <p className="text-sm font-semibold text-[#0B152B]">{item.title}</p>
                            ) : item.itemType === 'achievement' ? (
                              <>
                                <p className="text-sm font-semibold text-[#0B152B]">{item.title}</p>
                                <p className="text-sm text-[#334155] whitespace-pre-line">{item.description}</p>
                              </>
                            ) : (
                              <>
                                {showCustomTitle && (
                                  <p className="text-sm font-semibold text-[#0B152B]">{item.eventName}</p>
                                )}
                                <p className="text-sm text-[#334155] whitespace-pre-line">{item.description}</p>
                                {photos.length > 0 && (
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-xl">
                                    {photos.map((photo, pIdx) => {
                                      const src = photoSrc(photo.url || photo)
                                      return (
                                        <a key={pIdx} href={src} target="_blank" rel="noreferrer">
                                          <img
                                            src={src}
                                            alt={`Photo ${pIdx + 1}`}
                                            className="w-full h-24 object-cover rounded-md border border-[#DCE5F2]"
                                          />
                                        </a>
                                      )
                                    })}
                                  </div>
                                )}
                                {item.descriptionAfter && (
                                  <p className="text-sm text-[#334155] whitespace-pre-line">{item.descriptionAfter}</p>
                                )}
                              </>
                            )}
                          </div>

                          <div className="p-3 rounded-lg bg-white border border-[#FECACA] space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                              <MessageSquare size={13} />
                              Coordinator&apos;s Correction Note:
                            </div>
                            <p className="text-xs text-[#912018] whitespace-pre-wrap">
                              {note || 'Please update the activity details and resubmit.'}
                            </p>
                          </div>

                          <div>
                            <button
                              type="button"
                              onClick={() => setRevisingItem(item)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B152B] text-white text-xs font-semibold hover:bg-[#1E3A8A] transition-colors cursor-pointer"
                            >
                              <Edit3 size={13} /> Revise &amp; Resubmit
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {isAdmin &&
            coordReports.map((report) => {
              const coordName = report.forwardedBy
                ? `${report.forwardedBy.firstName || ''} ${report.forwardedBy.lastName || ''}`.trim()
                : 'Coordinator'
              const items = Array.isArray(report.curatedItems) ? report.curatedItems : []
              const countsByType = items.reduce((acc, it) => {
                const key = it.type || 'EVENT'
                acc[key] = (acc[key] || 0) + 1
                return acc
              }, {})

              return (
                <div
                  key={report._id}
                  className="bg-white border border-[#DCE5F2] rounded-xl p-4 shadow-sm space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-[#0B152B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {initials(coordName)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#0B152B] truncate">{coordName}</p>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                            Submitted
                          </span>
                        </div>
                        <p className="text-xs text-[#475569] truncate">
                          {report.department?.name || 'Department'} ·{' '}
                          <strong className="text-[#8F6317]">{report.cluster || 'Cluster'}</strong> ·{' '}
                          {formatDate(report.forwardedAt || report.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        dismiss()
                        navigate('/reports', { state: { previewReportId: report._id } })
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                    >
                      Preview Report <ArrowRight size={12} />
                    </button>
                  </div>

                  <div className="pl-12 space-y-1.5">
                    <p className="text-xs font-medium text-[#0B152B]">{report.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#FFFBEB] text-[#8F6317] text-[11px] font-semibold">
                        {items.length} curated activit{items.length === 1 ? 'y' : 'ies'}
                      </span>
                      {Object.entries(countsByType).map(([type, count]) => (
                        <span
                          key={type}
                          className="px-2 py-0.5 rounded bg-[#F2F6FC] text-[#475467] text-[10px] font-medium"
                        >
                          {count} {type.toLowerCase()}
                        </span>
                      ))}
                    </div>
                    {report.coordinatorComments && (
                      <p className="text-xs text-[#475569] bg-[#FFFBF2] border border-[#F4DBA3] rounded-md px-2.5 py-1.5">
                        &ldquo;{report.coordinatorComments}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-[#DCE5F2] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={dismiss}
            className="px-4 py-2 rounded-lg border border-[#D0D5DD] text-xs font-semibold text-[#475467] hover:bg-[#F8FAFD] transition-colors cursor-pointer"
          >
            Dismiss
          </button>
          <button
            type="button"
            onClick={() => {
              dismiss()
              navigate(isCoordinator ? '/approvals' : isFaculty ? '/dashboard' : '/reports')
            }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-[#C9962C] to-[#E0B563] hover:brightness-105 text-[#0B152B] text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            {isCoordinator ? (
              <>
                <ClipboardCheck size={14} /> Open Approval Queue
              </>
            ) : isFaculty ? (
              <>
                <Edit3 size={14} /> View in Dashboard
              </>
            ) : (
              <>
                <Layers size={14} /> Open Consolidation Center
              </>
            )}
          </button>
        </div>
      </div>
      {revisingItem && (
        <ActivityRevisionModal
          item={revisingItem}
          onClose={() => setRevisingItem(null)}
          onResubmitted={() => {
            const doneId = revisingItem._id || revisingItem.id
            setRevisingItem(null)
            setReturnedItems((prev) => {
              const next = prev.filter((it) => (it._id || it.id) !== doneId)
              if (next.length === 0) dismiss()
              return next
            })
            notifyDashboardRefresh()
          }}
        />
      )}
    </div>,
    document.body
  )
}
