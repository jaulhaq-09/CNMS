import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import newsletterService from '../../services/newsletterService'
import { formatDate, formatDateTime } from '../../utils/date'

const ROLE_LABELS = {
  SUPER_ADMIN: 'Admin',
  COORDINATOR: 'Coordinator',
  FACULTY: 'Faculty',
  GUEST: 'Guest',
}

const ROLE_BADGE_STYLES = {
  SUPER_ADMIN: 'bg-[#EEF2FF] text-[#1B2340] border-[#C7D2FE]',
  COORDINATOR: 'bg-[#FFFBF2] text-[#8F6317] border-[#F4DBA3]',
  FACULTY: 'bg-[#ECFDF3] text-[#067647] border-[#B7E4CE]',
  GUEST: 'bg-[#F2F4F7] text-[#475467] border-[#D0D5DD]',
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function pad2(n) {
  return String(n).padStart(2, '0')
}

function getCountdownParts(targetDate) {
  const diffMs = new Date(targetDate).getTime() - Date.now()
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const totalSec = Math.floor(diffMs / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60
  return { expired: false, days, hours, minutes, seconds }
}

/**
 * Live ticking digital countdown clock shown on Scheduled newsletter cards.
 */
export function LiveCountdownClock({ targetDate }) {
  const [parts, setParts] = useState(() => getCountdownParts(targetDate))

  useEffect(() => {
    setParts(getCountdownParts(targetDate))
    const timer = setInterval(() => {
      setParts(getCountdownParts(targetDate))
    }, 1000)
    return () => clearInterval(timer)
  }, [targetDate])

  if (parts.expired) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFFBF2] border border-[#F4DBA3] text-[11px] font-semibold text-[#8F6317]">
        <Clock size={12} className="animate-pulse" /> Publishing in next cycle…
      </span>
    )
  }

  const units = [
    { label: 'D', value: pad2(parts.days) },
    { label: 'H', value: pad2(parts.hours) },
    { label: 'M', value: pad2(parts.minutes) },
    { label: 'S', value: pad2(parts.seconds) },
  ]

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
      <Clock size={12} className="text-[#8F6317] shrink-0" />
      <span className="text-[11px] font-medium text-[#475467]">Publishes in</span>
      <div className="inline-flex items-center gap-1 font-sans tabular-nums">
        {units.map((u, idx) => (
          <React.Fragment key={u.label}>
            <span className="px-1.5 py-0.5 rounded bg-[#1B2340] text-white text-[11px] font-bold tabular-nums">
              {u.value}
              <span className="text-[9px] font-normal text-[#FBEBC9] ml-0.5">{u.label}</span>
            </span>
            {idx < units.length - 1 && (
              <span className="text-[11px] font-bold text-[#94A3B8]">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

/**
 * Reusable vertical up-to-down scrollable & stepper clock/date wheel column.
 */
function VerticalWheelColumn({ label, options, value, onChange, formatLabel = (v) => String(v) }) {
  const listRef = useRef(null)
  const currentIdx = Math.max(
    0,
    options.findIndex((o) => o === value)
  )

  useEffect(() => {
    const container = listRef.current
    if (!container) return
    const activeEl = container.querySelector(`[data-wheel-idx="${currentIdx}"]`)
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [currentIdx])

  const step = (delta) => {
    const nextIdx = (currentIdx + delta + options.length) % options.length
    onChange(options[nextIdx])
  }

  return (
    <div className="flex flex-col items-center">
      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] mb-1">
        {label}
      </span>
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label={`Previous ${label}`}
        className="w-full py-1 rounded-t-lg border border-[#E4E7EC] bg-[#F8F9FB] hover:bg-[#EEF2FF] text-[#1B2340] flex items-center justify-center cursor-pointer"
      >
        <ChevronUp size={14} />
      </button>
      <div
        ref={listRef}
        className="w-full h-36 overflow-y-auto border-x border-[#E4E7EC] bg-white divide-y divide-[#F2F4F7] snap-y snap-mandatory"
      >
        {options.map((opt, idx) => {
          const isSelected = opt === value
          return (
            <button
              key={opt}
              type="button"
              data-wheel-idx={idx}
              onClick={() => onChange(opt)}
              className={`w-full py-2 text-xs font-sans tabular-nums snap-center transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#1B2340] text-white font-bold'
                  : 'text-[#475467] hover:bg-[#FFFBF2]'
              }`}
            >
              {formatLabel(opt)}
            </button>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => step(1)}
        aria-label={`Next ${label}`}
        className="w-full py-1 rounded-b-lg border border-[#E4E7EC] bg-[#F8F9FB] hover:bg-[#EEF2FF] text-[#1B2340] flex items-center justify-center cursor-pointer"
      >
        <ChevronDown size={14} />
      </button>
    </div>
  )
}

/**
 * Fullscreen Email Dispatch & Publish Confirmation Popup.
 * Fetches and displays the exact count and details of every active user
 * who will receive this newsletter by email before Admin confirms publish.
 */
export function PublishNewsletterModal({ newsletter, publishing, onConfirm, onClose }) {
  const [loadingRecipients, setLoadingRecipients] = useState(false)
  const [recipientError, setRecipientError] = useState('')
  const [recipientData, setRecipientData] = useState(null)
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const newsletterId = newsletter?._id

  const loadRecipients = useCallback(async () => {
    if (!newsletterId) return
    setLoadingRecipients(true)
    setRecipientError('')
    try {
      const res = await newsletterService.getRecipients(newsletterId)
      setRecipientData(res?.data || null)
    } catch (err) {
      setRecipientError(
        err.response?.data?.message || 'Could not load recipient email list from the server.'
      )
    } finally {
      setLoadingRecipients(false)
    }
  }, [newsletterId])

  useEffect(() => {
    if (!newsletterId) {
      setRecipientData(null)
      setRecipientError('')
      setRoleFilter('ALL')
      setSearch('')
      return
    }
    loadRecipients()
  }, [newsletterId, loadRecipients])

  useEffect(() => {
    if (!newsletterId) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape' && !publishing) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [newsletterId, publishing, onClose])

  const allRecipients = useMemo(
    () => (Array.isArray(recipientData?.recipients) ? recipientData.recipients : []),
    [recipientData]
  )

  const roleCounts = useMemo(() => {
    const counts = { ALL: allRecipients.length, FACULTY: 0, COORDINATOR: 0, SUPER_ADMIN: 0 }
    allRecipients.forEach((r) => {
      if (r.role === 'FACULTY') counts.FACULTY += 1
      else if (r.role === 'COORDINATOR') counts.COORDINATOR += 1
      else if (r.role === 'SUPER_ADMIN') counts.SUPER_ADMIN += 1
    })
    return counts
  }, [allRecipients])

  const filteredRecipients = useMemo(() => {
    const term = search.trim().toLowerCase()
    return allRecipients.filter((r) => {
      if (roleFilter !== 'ALL' && r.role !== roleFilter) return false
      if (!term) return true
      const haystack = [
        r.fullName,
        r.email,
        ROLE_LABELS[r.role] || r.role,
        r.departmentName,
        r.departmentCode,
        r.designation,
        r.employeeId,
        ...(r.clusters || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(term)
    })
  }, [allRecipients, roleFilter, search])

  if (!newsletter) return null

  const totalRecipients = recipientData?.totalCount ?? allRecipients.length
  const issueEntriesCount = newsletter.recipients?.totalCount

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#0F172A]/80 backdrop-blur-xs p-2 sm:p-5 flex flex-col font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-newsletter-title"
    >
      <div className="flex-1 flex flex-col min-h-0 w-full bg-white rounded-2xl shadow-2xl border border-[#CBD5E1] overflow-hidden">
        {/* Top Navy Header */}
        <div className="bg-[#1B2340] text-white px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#C9962C]/20 border border-[#C9962C]/40 flex items-center justify-center text-[#E0B563] shrink-0">
              <Mail size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#E0B563] font-semibold">
                Email Dispatch &amp; Publish Verification
              </p>
              <h3 id="publish-newsletter-title" className="text-base sm:text-lg font-semibold truncate">
                Confirm &amp; Publish Newsletter
              </h3>
              <p className="text-xs text-white/75 truncate mt-0.5">{newsletter.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!loadingRecipients && !recipientError && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C9962C]/20 border border-[#C9962C]/40 text-xs font-semibold text-[#FBEBC9] tabular-nums">
                <Users size={14} />
                {totalRecipients} Email Recipient{totalRecipients === 1 ? '' : 's'}
              </span>
            )}
            <button
              type="button"
              disabled={publishing}
              onClick={onClose}
              aria-label="Close publish confirmation"
              className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Summary & Issue Details Strip */}
        <div className="px-5 sm:px-6 py-4 bg-[#FAFBFD] border-b border-[#E4E7EC] shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#FFFBF2] border border-[#F4DBA3] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8F6317]">
                  Total Email Recipients
                </span>
                <Users size={15} className="text-[#8F6317]" />
              </div>
              <p className="text-2xl font-semibold text-[#92400E] mt-1 tabular-nums">
                {loadingRecipients ? '…' : recipientError ? '—' : totalRecipients}
              </p>
              <p className="text-[11px] text-[#B54708] mt-0.5">
                Active accounts receiving this issue by email
              </p>
            </div>

            <div className="rounded-xl bg-white border border-[#E4E7EC] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Recipients By Role
                </span>
                <ShieldCheck size={15} className="text-[#1B2340]" />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs tabular-nums">
                <span className="px-2 py-0.5 rounded-md bg-[#ECFDF3] text-[#067647] font-semibold">
                  Faculty: {loadingRecipients ? '…' : roleCounts.FACULTY}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#FFFBF2] text-[#8F6317] font-semibold">
                  Coordinators: {loadingRecipients ? '…' : roleCounts.COORDINATOR}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#1B2340] font-semibold">
                  Admin: {loadingRecipients ? '…' : roleCounts.SUPER_ADMIN}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-[#E4E7EC] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Distribution Scope
                </span>
                <Building2 size={15} className="text-[#475467]" />
              </div>
              <p className="text-xs font-semibold text-[#1B2340] mt-1.5 line-clamp-1">
                {newsletter.department?.name || 'College-wide (All Departments)'}
              </p>
              <p className="text-[11px] text-[#667085] mt-1">
                {newsletter.periodStartDate && formatDate(newsletter.periodStartDate)}
                {newsletter.periodEndDate && ` – ${formatDate(newsletter.periodEndDate)}`}
              </p>
            </div>

            <div className="rounded-xl bg-white border border-[#E4E7EC] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Issue Details
                </span>
                <FileText size={15} className="text-[#475467]" />
              </div>
              <p className="text-xs font-semibold text-[#1B2340] mt-1.5 tabular-nums">
                {issueEntriesCount != null
                  ? `${issueEntriesCount} formatted entries included`
                  : 'Formatted institutional edition'}
              </p>
              <p className="text-[11px] text-[#667085] mt-1 truncate">
                {newsletter.sourceReport?.name
                  ? `Source: ${newsletter.sourceReport.name}`
                  : 'Status moves from DRAFT → PUBLISHED'}
              </p>
            </div>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="px-5 sm:px-6 py-3 bg-white border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1 bg-[#F2F4F7] p-1 rounded-lg text-xs">
            {[
              { id: 'ALL', label: `All (${roleCounts.ALL})` },
              { id: 'FACULTY', label: `Faculty (${roleCounts.FACULTY})` },
              { id: 'COORDINATOR', label: `Coordinators (${roleCounts.COORDINATOR})` },
              { id: 'SUPER_ADMIN', label: `Admin (${roleCounts.SUPER_ADMIN})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setRoleFilter(pill.id)}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer tabular-nums ${
                  roleFilter === pill.id
                    ? 'bg-[#1B2340] text-white shadow-xs'
                    : 'text-[#475467] hover:text-[#1B2340]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, department, cluster…"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#D0D5DD] text-xs text-[#1B2340] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#C9962C]"
              />
            </div>
            <button
              type="button"
              onClick={loadRecipients}
              disabled={loadingRecipients}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#344054] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={loadingRecipients ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* Scrollable Recipient Email Table */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 bg-[#F8F9FB]">
          {loadingRecipients ? (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center gap-2 text-[#667085]">
              <RefreshCw size={22} className="animate-spin text-[#8F6317]" />
              <p className="text-sm font-medium text-[#1B2340]">Loading recipient email list…</p>
              <p className="text-xs">Checking active users in MongoDB matching this issue&apos;s scope.</p>
            </div>
          ) : recipientError ? (
            <div className="rounded-xl bg-[#FEF3F2] border border-[#FECDCA] p-6 text-center space-y-3 max-w-lg mx-auto my-8">
              <AlertCircle size={24} className="mx-auto text-[#B42318]" />
              <p className="text-sm font-semibold text-[#912018]">{recipientError}</p>
              <button
                type="button"
                onClick={loadRecipients}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#B42318] hover:bg-[#912018] text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw size={13} /> Retry Loading Recipients
              </button>
            </div>
          ) : filteredRecipients.length === 0 ? (
            <div className="rounded-xl bg-white border border-dashed border-[#D0D5DD] p-10 text-center space-y-2 max-w-lg mx-auto my-8">
              <Mail size={24} className="mx-auto text-[#98A2B3]" />
              <p className="text-sm font-semibold text-[#1B2340]">
                {allRecipients.length === 0
                  ? 'No active recipients matched for email delivery'
                  : 'No recipients match your current search or role filter'}
              </p>
              <p className="text-xs text-[#667085]">
                {allRecipients.length === 0
                  ? 'You can still publish this newsletter to make it visible on the portal, or add active users under User Management first.'
                  : 'Clear the search box or switch the role filter back to All.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E4E7EC] rounded-xl shadow-xs overflow-hidden">
              <div className="px-4 py-2.5 bg-[#FAFBFD] border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#667085]">
                <span>
                  Showing <strong className="text-[#1B2340] tabular-nums">{filteredRecipients.length}</strong> of{' '}
                  <strong className="text-[#1B2340] tabular-nums">{totalRecipients}</strong> recipient email
                  {totalRecipients === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1 text-[#067647] font-medium">
                  <CheckCircle2 size={13} />
                  Individual private emails sent per recipient
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAECF0] bg-[#F8F9FB] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                      <th className="py-2.5 pl-4 pr-2 w-12">#</th>
                      <th className="py-2.5 px-3">Recipient User</th>
                      <th className="py-2.5 px-3">Email Address</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Department &amp; Clusters</th>
                      <th className="py-2.5 pl-3 pr-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7] text-xs">
                    {filteredRecipients.map((recipient, idx) => (
                      <tr key={recipient._id || recipient.email} className="hover:bg-[#FFFBF2]/50 transition-colors">
                        <td className="py-3 pl-4 pr-2 text-[#667085] font-medium tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-full bg-[#1B2340] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                              {getInitials(recipient.fullName)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#1B2340] truncate">{recipient.fullName}</p>
                              {recipient.designation && (
                                <p className="text-[11px] text-[#667085] truncate">{recipient.designation}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#1B2340] break-all">
                            <Mail size={13} className="text-[#8F6317] shrink-0" />
                            {recipient.email}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1">
                            {(recipient.roles || [recipient.role]).map((r) => (
                              <span
                                key={r}
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  ROLE_BADGE_STYLES[r] || ROLE_BADGE_STYLES.GUEST
                                }`}
                              >
                                {ROLE_LABELS[r] || r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-[#344054] font-medium">
                            {recipient.departmentName}
                            {recipient.departmentCode ? ` (${recipient.departmentCode})` : ''}
                          </p>
                          {Array.isArray(recipient.clusters) && recipient.clusters.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {recipient.clusters.map((cluster) => (
                                <span
                                  key={cluster}
                                  className="px-1.5 py-0.5 rounded bg-[#FFFBF2] border border-[#F4DBA3] text-[10px] font-medium text-[#8F6317]"
                                >
                                  {cluster}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right text-[11px] text-[#667085] tabular-nums">
                          {recipient.employeeId ? `ID: ${recipient.employeeId}` : 'Active User'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Confirmation Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#475467]">
            {loadingRecipients ? (
              <span>Preparing recipient summary…</span>
            ) : recipientError ? (
              <span>Recipient preview could not load — you can retry or still proceed to publish.</span>
            ) : (
              <span>
                Publishing will mark this issue as <strong className="text-[#067647]">PUBLISHED</strong> and send{' '}
                <strong className="text-[#1B2340] tabular-nums">{totalRecipients}</strong> email
                {totalRecipients === 1 ? '' : 's'} to the recipients listed above.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={publishing}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#344054] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={publishing || loadingRecipients}
              onClick={() => onConfirm(newsletter._id)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-gradient-to-r from-[#C9962C] to-[#E0B563] hover:brightness-105 text-[#1B2340] text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer tabular-nums"
            >
              <Send size={13} />
              {publishing
                ? `Publishing & Sending (${totalRecipients})…`
                : `Confirm & Publish to ${totalRecipients} User${totalRecipients === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Clock-style Schedule Newsletter Modal with vertical scrolling Date & Time wheels.
 */
export function ScheduleNewsletterModal({ newsletter, saving, initialDate, onConfirm, onClose }) {
  const defaultDate = useMemo(() => {
    if (initialDate && new Date(initialDate).getTime() > Date.now()) {
      return new Date(initialDate)
    }
    const d = new Date()
    d.setHours(d.getHours() + 1, 0, 0, 0)
    return d
  }, [initialDate])

  const [year, setYear] = useState(defaultDate.getFullYear())
  const [month, setMonth] = useState(defaultDate.getMonth()) // 0-11
  const [day, setDay] = useState(defaultDate.getDate()) // 1-31
  const rawH = defaultDate.getHours()
  const [hour12, setHour12] = useState(rawH % 12 === 0 ? 12 : rawH % 12)
  const [minute, setMinute] = useState(defaultDate.getMinutes())
  const [ampm, setAmpm] = useState(rawH >= 12 ? 'PM' : 'AM')

  const baseYear = new Date().getFullYear()
  const years = useMemo(() => [baseYear, baseYear + 1, baseYear + 2, baseYear + 3], [baseYear])
  const monthIndices = useMemo(() => MONTHS.map((_, i) => i), [])
  const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [year, month])
  const days = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => i + 1), [daysInMonth])
  const hours = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), [])
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), [])

  useEffect(() => {
    if (day > daysInMonth) setDay(daysInMonth)
  }, [day, daysInMonth])

  const selectedDate = useMemo(() => {
    let h24 = hour12 % 12
    if (ampm === 'PM') h24 += 12
    return new Date(year, month, Math.min(day, daysInMonth), h24, minute, 0, 0)
  }, [year, month, day, daysInMonth, hour12, minute, ampm])

  const applyPreset = (dateObj) => {
    setYear(dateObj.getFullYear())
    setMonth(dateObj.getMonth())
    setDay(dateObj.getDate())
    const h = dateObj.getHours()
    setHour12(h % 12 === 0 ? 12 : h % 12)
    setMinute(dateObj.getMinutes())
    setAmpm(h >= 12 ? 'PM' : 'AM')
  }

  const isFuture = selectedDate.getTime() > Date.now()

  if (!newsletter) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-newsletter-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-[#E4E7EC] w-full max-w-2xl overflow-hidden">
        <div className="bg-[#1B2340] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-1.5 rounded-lg bg-[#C9962C]/20 text-[#FBEBC9]">
              <Calendar size={16} />
            </span>
            <div className="min-w-0">
              <h3 id="schedule-newsletter-title" className="text-sm font-semibold truncate">
                Schedule Newsletter Delivery
              </h3>
              <p className="text-[11px] text-white/75 truncate">{newsletter.name}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="text-white/75 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#667085]">Quick pick:</span>
            <button
              type="button"
              onClick={() => {
                const d = new Date()
                d.setHours(d.getHours() + 1, 0, 0, 0)
                applyPreset(d)
              }}
              className="px-2.5 py-1 rounded-md border border-[#E4E7EC] bg-[#F8F9FB] hover:border-[#C9962C] text-[11px] font-semibold text-[#1B2340] cursor-pointer"
            >
              In 1 Hour
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date()
                d.setDate(d.getDate() + 1)
                d.setHours(9, 0, 0, 0)
                applyPreset(d)
              }}
              className="px-2.5 py-1 rounded-md border border-[#E4E7EC] bg-[#F8F9FB] hover:border-[#C9962C] text-[11px] font-semibold text-[#1B2340] cursor-pointer"
            >
              Tomorrow 9:00 AM
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date()
                d.setHours(17, 0, 0, 0)
                if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1)
                applyPreset(d)
              }}
              className="px-2.5 py-1 rounded-md border border-[#E4E7EC] bg-[#F8F9FB] hover:border-[#C9962C] text-[11px] font-semibold text-[#1B2340] cursor-pointer"
            >
              Next 5:00 PM
            </button>
          </div>

          {/* Vertical Up-to-Down Counting Wheels for Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Date Wheels */}
            <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFD] p-3 space-y-2">
              <div className="text-xs font-bold text-[#1B2340] flex items-center gap-1.5">
                <Calendar size={13} className="text-[#8F6317]" /> Select Date
              </div>
              <div className="grid grid-cols-3 gap-2">
                <VerticalWheelColumn
                  label="Day"
                  options={days}
                  value={Math.min(day, daysInMonth)}
                  onChange={setDay}
                  formatLabel={pad2}
                />
                <VerticalWheelColumn
                  label="Month"
                  options={monthIndices}
                  value={month}
                  onChange={setMonth}
                  formatLabel={(m) => MONTHS[m]}
                />
                <VerticalWheelColumn
                  label="Year"
                  options={years}
                  value={year}
                  onChange={setYear}
                />
              </div>
            </div>

            {/* Clock Time Wheels */}
            <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFD] p-3 space-y-2">
              <div className="text-xs font-bold text-[#1B2340] flex items-center gap-1.5">
                <Clock size={13} className="text-[#8F6317]" /> Select Time
              </div>
              <div className="grid grid-cols-3 gap-2">
                <VerticalWheelColumn
                  label="Hour"
                  options={hours}
                  value={hour12}
                  onChange={setHour12}
                  formatLabel={pad2}
                />
                <VerticalWheelColumn
                  label="Minute"
                  options={minutes}
                  value={minute}
                  onChange={setMinute}
                  formatLabel={pad2}
                />
                <VerticalWheelColumn
                  label="Period"
                  options={['AM', 'PM']}
                  value={ampm}
                  onChange={setAmpm}
                />
              </div>
            </div>
          </div>

          {/* Selected Date & Live Countdown Preview */}
          <div
            className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
              isFuture
                ? 'bg-[#FFFBF2] border-[#F4DBA3]'
                : 'bg-[#FEF3F2] border-[#FECDCA]'
            }`}
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                Scheduled Delivery
              </p>
              <p className="text-sm font-bold text-[#1B2340]">
                {formatDateTime(selectedDate)}
              </p>
            </div>
            {isFuture ? (
              <LiveCountdownClock targetDate={selectedDate} />
            ) : (
              <span className="text-xs font-semibold text-[#B42318]">
                Please choose a future date &amp; time
              </span>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-gray-50 text-xs font-semibold text-[#475467] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || !isFuture}
              onClick={() => onConfirm(newsletter._id, selectedDate.toISOString())}
              className="px-5 py-2 rounded-lg bg-[#1B2340] hover:bg-[#29345A] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Scheduling…' : 'Confirm Schedule'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
