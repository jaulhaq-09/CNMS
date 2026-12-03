import React, { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Eye,
  Printer,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import newsletterService from '../services/newsletterService'
import reportService from '../services/reportService'
import usePermissions from '../hooks/usePermissions'
import { PERMISSIONS } from '../config/permissions'
import Pagination from '../components/common/Pagination'
import { formatDate, formatDateTime } from '../utils/date'
import PageHeader from '../components/common/PageHeader'
import FormattedBmsitReportDocument from '../components/report/FormattedBmsitReportDocument'
import {
  LiveCountdownClock,
  PublishNewsletterModal,
  ScheduleNewsletterModal,
} from '../components/newsletter/NewsletterPublishScheduleModals'

const TABS = [
  { key: '', label: 'All' },
  { key: 'DRAFT', label: 'Drafts' },
  { key: 'SCHEDULED', label: 'Scheduled' },
  { key: 'PUBLISHED', label: 'Published' },
]

const STATUS_STYLES = {
  DRAFT: 'bg-amber-100 text-amber-800',
  SCHEDULED: 'bg-[#EEF2FF] text-[#0B152B]',
  PUBLISHED: 'bg-[#ECFDF5] text-[#0F766E]',
  ARCHIVE: 'bg-[#F2F6FC] text-[#475569]',
}

export default function NewslettersPage() {
  const { can, role } = usePermissions()
  const location = useLocation()
  const navigate = useNavigate()
  const isAdmin = role === 'SUPER_ADMIN'
  const canManage = can(PERMISSIONS.NEWSLETTER_PUBLISH)
  const visibleTabs = canManage ? TABS : TABS.filter((t) => t.key === 'PUBLISHED')

  // Master Consolidated Reports (Admin only)
  const [masterReports, setMasterReports] = useState([])
  const [masterLoading, setMasterLoading] = useState(false)
  const [previewMaster, setPreviewMaster] = useState(null)
  const [creatingFromMasterId, setCreatingFromMasterId] = useState(null)
  const [confirmDeleteMasterId, setConfirmDeleteMasterId] = useState(null)
  const [deletingMasterId, setDeletingMasterId] = useState(null)

  // Newsletters list
  const [newsletters, setNewsletters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState(canManage ? '' : 'PUBLISHED')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ totalPages: 1 })

  // Preview Modal State
  const [previewItem, setPreviewItem] = useState(null)
  const [loadingPreviewId, setLoadingPreviewId] = useState(null)

  // Card & Modal actions
  const [scheduleModalItem, setScheduleModalItem] = useState(null)
  const [publishModalItem, setPublishModalItem] = useState(null)
  const [actioningId, setActioningId] = useState(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)
  const [highlightedNewsletterId, setHighlightedNewsletterId] = useState(null)

  const loadMasterReports = useCallback(async () => {
    if (!isAdmin) return []
    setMasterLoading(true)
    try {
      const res = await reportService.getMasterReports()
      const list = Array.isArray(res?.data) ? res.data : []
      setMasterReports(list)
      return list
    } catch {
      return []
    } finally {
      setMasterLoading(false)
    }
  }, [isAdmin])

  const load = useCallback(
    async (pageNum = 1, status = tab) => {
      try {
        setLoading(true)
        setError('')
        const filters = status ? { status } : {}
        const response = await newsletterService.getAll(filters, pageNum, 10)
        setNewsletters(response.data || [])
        setPagination({ totalPages: response.pagination?.totalPages || 1 })
        setPage(pageNum)
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load newsletters.')
      } finally {
        setLoading(false)
      }
    },
    [tab]
  )

  useEffect(() => {
    load(1, tab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  useEffect(() => {
    loadMasterReports()
  }, [loadMasterReports])

  const openPreviewModal = async (newsletterOrId) => {
    const id = typeof newsletterOrId === 'string' ? newsletterOrId : newsletterOrId?._id
    if (!id) return
    setLoadingPreviewId(id)
    try {
      const res = await newsletterService.getById(id)
      setPreviewItem(res?.data || (typeof newsletterOrId === 'object' ? newsletterOrId : null))
    } catch {
      if (typeof newsletterOrId === 'object') setPreviewItem(newsletterOrId)
      else toast.error('Could not load newsletter preview.')
    } finally {
      setLoadingPreviewId(null)
    }
  }

  // Handle redirect after Consolidate or Reports -> Preview Report
  useEffect(() => {
    const newsletterId = location.state?.newsletterId
    const masterReportId = location.state?.masterReportId
    if (!newsletterId && !masterReportId) return

    navigate(location.pathname, { replace: true, state: null })

    if (newsletterId) {
      setPreviewMaster(null)
      setPreviewItem(null)
      setTab('')
      setHighlightedNewsletterId(newsletterId)
      load(1, '')
      return
    }

    if (masterReportId) {
      loadMasterReports().then((list) => {
        const match = list.find((m) => m._id === masterReportId)
        if (match) setPreviewMaster(match)
      })
    }
  }, [location.pathname, location.state, navigate, load, loadMasterReports])

  useEffect(() => {
    if (!highlightedNewsletterId) return
    const timer = setTimeout(() => {
      const el = document.getElementById(`newsletter-card-${highlightedNewsletterId}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
    const clearTimer = setTimeout(() => setHighlightedNewsletterId(null), 5000)
    return () => {
      clearTimeout(timer)
      clearTimeout(clearTimer)
    }
  }, [highlightedNewsletterId, newsletters])

  const handleGenerateFromMaster = async (masterId) => {
    if (!masterId) return
    setCreatingFromMasterId(masterId)
    try {
      const res = await newsletterService.generateFromConsolidatedReport(masterId)
      toast.success(res.message || 'Final newsletter is ready below!')
      setPreviewMaster(null)
      setPreviewItem(null)
      setTab('')
      await Promise.all([load(1, ''), loadMasterReports()])
      if (res?.data?._id) setHighlightedNewsletterId(res.data._id)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not generate final newsletter.')
    } finally {
      setCreatingFromMasterId(null)
    }
  }

  const handleDeleteMasterReport = async (master) => {
    setDeletingMasterId(master._id)
    try {
      await reportService.deleteMasterReport(master._id)
      setConfirmDeleteMasterId(null)
      if (previewMaster?._id === master._id) setPreviewMaster(null)
      toast.success(`Deleted consolidated report "${master.name}".`)
      loadMasterReports()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete consolidated report.')
    } finally {
      setDeletingMasterId(null)
    }
  }

  const handlePublish = async (id) => {
    setActioningId(id)
    try {
      await newsletterService.publish(id)
      toast.success('Newsletter published and emailed')
      setPublishModalItem(null)
      if (previewItem?._id === id) setPreviewItem(null)
      await Promise.all([load(page), loadMasterReports()])
    } catch (err) {
      const message = err.response?.data?.message || 'Could not publish this newsletter.'
      setError(message)
      toast.error(message)
      setPublishModalItem(null)
    } finally {
      setActioningId(null)
    }
  }

  const handleSchedule = async (id, isoDateString) => {
    if (!isoDateString || new Date(isoDateString).getTime() <= Date.now()) {
      toast.error('Choose a date and time in the future.')
      return
    }
    setActioningId(id)
    try {
      await newsletterService.schedule(id, isoDateString)
      toast.success('Newsletter scheduled')
      setScheduleModalItem(null)
      await Promise.all([load(page), loadMasterReports()])
    } catch (err) {
      const message = err.response?.data?.message || 'Could not schedule this newsletter.'
      setError(message)
      toast.error(message)
    } finally {
      setActioningId(null)
    }
  }

  const handleDelete = async (id) => {
    try {
      await newsletterService.delete(id)
      toast.success('Newsletter deleted')
      setDeleteConfirmId(null)
      if (previewItem?._id === id) setPreviewItem(null)
      await Promise.all([load(page), loadMasterReports()])
    } catch (err) {
      const message = err.response?.data?.message || 'Could not delete this newsletter.'
      setError(message)
      toast.error(message)
    }
  }

  const printLegacyIframe = (html) => {
    const win = window.open('', '_blank', 'width=960,height=800')
    if (!win) {
      window.print()
      return
    }
    win.document.open()
    win.document.write(html || '')
    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 350)
  }

  return (
    <div className="space-y-5 font-sans">
      {isAdmin ? (
        <div className="bg-white border border-[#DCE5F2] rounded-2xl overflow-hidden shadow-xs">
          <div className="h-1 bg-gradient-to-r from-[#1E3A8A] via-[#D4A037] to-[#0D9488]" />
          <div className="p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#0B152B]">
                Final Consolidated Reports &amp; Newsletters
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Preview consolidated institutional reports, export PDF, generate the final newsletter, schedule, or publish via email.
              </p>
            </div>

            <div className="pt-3 border-t border-[#EDF2F9] flex flex-wrap items-center gap-2 text-xs text-[#475569]">
              <button
                type="button"
                onClick={() => navigate('/reports')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2F6FC] border border-[#DCE5F2] font-semibold text-[#0B152B] hover:border-[#2563EB] cursor-pointer"
              >
                <span className="w-4 h-4 rounded-full bg-[#1E3A8A] text-white text-[10px] font-bold flex items-center justify-center">
                  1
                </span>
                Consolidate Coordinator Reports
              </button>
              <ArrowRight size={13} className="text-[#94A3B8]" />
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFBF2] border border-[#F4DBA3] font-semibold text-[#8F6317]">
                <span className="w-4 h-4 rounded-full bg-[#D4A037] text-[#0B152B] text-[10px] font-bold flex items-center justify-center">
                  2
                </span>
                Preview Final Consolidated Report &amp; Export PDF
              </span>
              <ArrowRight size={13} className="text-[#94A3B8]" />
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] font-semibold text-[#0F766E]">
                <span className="w-4 h-4 rounded-full bg-[#0D9488] text-white text-[10px] font-bold flex items-center justify-center">
                  3
                </span>
                Generate Newsletter &amp; Publish
              </span>
            </div>
          </div>
        </div>
      ) : (
        <PageHeader
          title="Newsletters"
          description={
            canManage
              ? 'Review drafted monthly college newsletters, preview PDF pages, then schedule or publish.'
              : 'Published college newsletters.'
          }
        />
      )}

      {/* Consolidated Master Reports + Newsletters */}
      <div className="space-y-6">
          {/* Consolidated Master Reports Section (Admin only) */}
          {isAdmin && (masterLoading || masterReports.length > 0) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award size={16} className="text-[#0F766E]" />
                  <h3 className="text-sm font-semibold text-[#0B152B] tabular-nums">
                    Consolidated Master Reports ({masterReports.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/reports')}
                  className="text-xs font-semibold text-[#8F6317] hover:underline cursor-pointer"
                >
                  + Consolidate More in Reports
                </button>
              </div>

              {masterLoading && masterReports.length === 0 ? (
                <div className="bg-white border border-[#DCE5F2] rounded-xl p-4 text-xs text-[#475569]">
                  Loading consolidated reports…
                </div>
              ) : (
                <div className="space-y-2.5">
                  {masterReports.map((master) => {
                    const items = Array.isArray(master.curatedItems) ? master.curatedItems : []
                    const sourceClusters = [
                      ...new Set(
                        (master.sourceReportIds || []).map((sr) => sr?.cluster).filter(Boolean)
                      ),
                    ]
                    const isConfirmingDelete = confirmDeleteMasterId === master._id
                    const isDeleting = deletingMasterId === master._id
                    const hasNewsletter = Boolean(master.newsletter)

                    return (
                      <div
                        key={master._id}
                        className="bg-[#FAFDFB] border border-[#B7E4CE] rounded-xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm sm:text-base font-semibold text-[#0B152B] truncate">
                              {master.name}
                            </h4>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#0F766E]">
                              Consolidated Master Report
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[11px] font-semibold text-[#0B152B]">
                              {items.length} formatted {items.length === 1 ? 'entry' : 'entries'}
                            </span>
                            {hasNewsletter && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFFBF2] border border-[#F4DBA3] text-[#8F6317]">
                                Newsletter: {master.newsletter.status}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#475569]">
                            Merged {master.summary?.totalCoordinators || master.sourceReportIds?.length || 0}{' '}
                            coordinator report(s)
                            {sourceClusters.length > 0 ? ` (${sourceClusters.join(', ')})` : ''} ·{' '}
                            {new Date(master.summary?.consolidatedAt || master.createdAt).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewMaster(master)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Eye size={13} /> Preview &amp; Export PDF
                          </button>

                          <button
                            type="button"
                            disabled={creatingFromMasterId === master._id || items.length === 0}
                            onClick={() => handleGenerateFromMaster(master._id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#C9962C] to-[#E0B563] hover:brightness-105 text-[#0B152B] text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            <BookOpen size={13} />
                            {creatingFromMasterId === master._id
                              ? 'Generating…'
                              : hasNewsletter
                              ? 'Open Final Newsletter'
                              : 'Generate Final Newsletter'}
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
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMasterId(master._id)}
                              title="Delete consolidated report and restore coordinator reports to Pending"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Status Filter Pills for Newsletters */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {visibleTabs.map((t) => (
                  <button
                    key={t.key || 'all'}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      tab === t.key
                        ? 'bg-[#0B152B] text-white border-[#0B152B]'
                        : 'bg-white text-[#475467] border-[#DCE5F2] hover:bg-[#F2F6FC]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-[#B91C1C]">{error}</p>}

            {/* Newsletters List */}
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white border border-[#DCE5F2] rounded-xl p-5 space-y-2">
                    <div className="h-4 w-1/3 bg-[#F2F6FC] rounded animate-pulse" />
                    <div className="h-3 w-1/4 bg-[#F2F6FC] rounded animate-pulse" />
                  </div>
                ))}
              </div>
            ) : newsletters.length === 0 ? (
              <div className="bg-white border border-dashed border-[#D0D5DD] rounded-xl p-10 text-center">
                <p className="text-sm text-[#475569]">
                  {canManage
                    ? tab
                      ? 'No newsletters in this status tab.'
                      : 'No final newsletters generated yet. Consolidate coordinator reports in Reports and click Generate Final Newsletter.'
                    : 'No newsletters have been published yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {newsletters.map((newsletter) => {
                  const id = newsletter._id
                  const isDraftOrScheduled =
                    newsletter.status === 'DRAFT' || newsletter.status === 'SCHEDULED'

                  return (
                    <div
                      key={id}
                      id={`newsletter-card-${id}`}
                      className={`rounded-xl p-4 sm:p-5 shadow-xs space-y-3 border transition-all ${
                        highlightedNewsletterId === id
                          ? 'bg-[#FFFBF2] border-[#C9962C] ring-2 ring-[#C9962C]/30'
                          : 'bg-white border-[#DCE5F2]'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <BookOpen size={15} className="text-[#8F6317] shrink-0" />
                            <h3 className="text-sm sm:text-base font-semibold text-[#0B152B] truncate">
                              {newsletter.name}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                STATUS_STYLES[newsletter.status] || 'bg-[#F2F6FC] text-[#475569]'
                              }`}
                            >
                              {newsletter.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                            <span>
                              {newsletter.periodStartDate && formatDate(newsletter.periodStartDate)}
                              {newsletter.periodEndDate && ` – ${formatDate(newsletter.periodEndDate)}`}
                            </span>
                            <span>· {newsletter.department?.name || 'College-wide'}</span>
                            {newsletter.recipients?.totalCount != null && (
                              <span>· {newsletter.recipients.totalCount} items</span>
                            )}
                            {newsletter.sourceReport?.name && (
                              <span className="text-[#8F6317] font-medium">
                                · Source: {newsletter.sourceReport.name}
                              </span>
                            )}
                          </div>

                          {newsletter.status === 'PUBLISHED' && (
                            <p className="text-xs text-[#0F766E] font-medium">
                              Sent to {newsletter.deliveryStats?.totalSent ?? 0} recipients
                              {newsletter.deliveryStats?.delivered != null &&
                                ` · ${newsletter.deliveryStats.delivered} delivered`}
                            </p>
                          )}
                          {newsletter.status === 'SCHEDULED' && newsletter.scheduledFor && (
                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                              <span className="text-xs text-[#0B152B] font-medium">
                                Scheduled for {formatDateTime(newsletter.scheduledFor)}
                              </span>
                              <LiveCountdownClock targetDate={newsletter.scheduledFor} />
                            </div>
                          )}
                        </div>

                        {/* Clean Action Bar */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={loadingPreviewId === id}
                            onClick={() => openPreviewModal(newsletter)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B152B] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <Eye size={13} />
                            {loadingPreviewId === id ? 'Opening…' : 'Preview & PDF'}
                          </button>

                          {canManage && newsletter.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => setPublishModalItem(newsletter)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#C9962C] to-[#E0B563] text-[#0B152B] text-xs font-bold hover:brightness-105 cursor-pointer"
                            >
                              <Send size={12} /> Publish Now
                            </button>
                          )}

                          {canManage && isDraftOrScheduled && (
                            <button
                              type="button"
                              onClick={() => setScheduleModalItem(newsletter)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F8FAFD] text-xs font-semibold text-[#344054] cursor-pointer"
                            >
                              <Calendar size={13} />
                              {newsletter.status === 'SCHEDULED' ? 'Reschedule' : 'Schedule'}
                            </button>
                          )}

                          {canManage &&
                            (deleteConfirmId === id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(null)}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            ))}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <Pagination
              currentPage={page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => load(p)}
            />
          </div>
      </div>

      {/* MODAL 1: Fullscreen Preview of Consolidated Master Report (with Generate Final Newsletter + Print/PDF) */}
      {previewMaster && (
        <FormattedBmsitReportDocument
          enableReader
          defaultFullscreen
          onClose={() => setPreviewMaster(null)}
          title={previewMaster.name || 'BMSIT&M Institutional Monthly Newsletter Report'}
          subtitle={`Master Consolidated Report · ${previewMaster.curatedItems?.length || 0} formatted entries`}
          items={previewMaster.curatedItems || []}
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
                disabled={creatingFromMasterId === previewMaster._id}
                onClick={() => handleGenerateFromMaster(previewMaster._id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#E0B563] text-[#0B152B] text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <BookOpen size={12} />{' '}
                {creatingFromMasterId === previewMaster._id
                  ? 'Generating…'
                  : previewMaster.newsletter
                  ? 'Open Final Newsletter'
                  : 'Generate Final Newsletter'}
              </button>
            </>
          }
        />
      )}

      {/* MODAL 2: Fullscreen Preview of Newsletter Issue */}
      {previewItem &&
        (Array.isArray(previewItem.sourceReport?.curatedItems) &&
        previewItem.sourceReport.curatedItems.length > 0 ? (() => {
          const volMatch = String(previewItem.name || '').match(/Volume\s+(\d+)/i)
          const issMatch = String(previewItem.name || '').match(/Issue\s+(\d+)/i)
          return (
          <FormattedBmsitReportDocument
            enableReader
            defaultFullscreen
            onClose={() => setPreviewItem(null)}
            title={previewItem.name}
            subtitle={previewItem.description || 'BMSIT&M Institutional Monthly Newsletter'}
            volume={volMatch ? Number(volMatch[1]) : undefined}
            issue={issMatch ? Number(issMatch[1]) : undefined}
            items={previewItem.sourceReport.curatedItems}
            readerActions={
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <Printer size={13} /> Print / PDF
                </button>
                {canManage && previewItem.status === 'DRAFT' && (
                  <button
                    type="button"
                    disabled={actioningId === previewItem._id}
                    onClick={() => setPublishModalItem(previewItem)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#E0B563] text-[#0B152B] text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Send size={12} /> Publish &amp; Email Now
                  </button>
                )}
              </>
            }
          />
          )
        })() : (
          <div className="fixed inset-0 z-50 bg-[#0F172A]/85 backdrop-blur-xs p-2 sm:p-4 flex flex-col">
            <div className="flex-1 flex flex-col min-h-0 rounded-xl border border-[#CBD5E1] overflow-hidden bg-[#DDE3EC]">
              <div className="bg-[#0B152B] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpen size={15} className="text-[#E0B563] shrink-0" />
                  <span className="text-xs font-semibold truncate">{previewItem.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-white">
                    {previewItem.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printLegacyIframe(previewItem.compiledHtml)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Printer size={13} /> Print / PDF
                  </button>
                  {canManage && previewItem.status === 'DRAFT' && (
                    <button
                      type="button"
                      disabled={actioningId === previewItem._id}
                      onClick={() => setPublishModalItem(previewItem)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C9962C] hover:bg-[#E0B563] text-[#0B152B] text-[11px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Send size={12} /> Publish Now
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <X size={13} /> Close
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-0 p-3 sm:p-5 overflow-auto flex justify-center">
                <iframe
                  title={`Preview of ${previewItem.name}`}
                  sandbox=""
                  srcDoc={previewItem.compiledHtml}
                  className="w-full max-w-[900px] h-full min-h-[600px] rounded-lg border border-gray-300 bg-white shadow-lg"
                />
              </div>
            </div>
          </div>
        ))}

      {/* Clean Publish Confirmation Modal */}
      <PublishNewsletterModal
        newsletter={publishModalItem}
        publishing={Boolean(publishModalItem && actioningId === publishModalItem._id)}
        onConfirm={handlePublish}
        onClose={() => setPublishModalItem(null)}
      />

      {/* Clock-Style Up-to-Down Date & Time Schedule Modal */}
      <ScheduleNewsletterModal
        newsletter={scheduleModalItem}
        initialDate={scheduleModalItem?.scheduledFor}
        saving={Boolean(scheduleModalItem && actioningId === scheduleModalItem._id)}
        onConfirm={handleSchedule}
        onClose={() => setScheduleModalItem(null)}
      />
    </div>
  )
}
