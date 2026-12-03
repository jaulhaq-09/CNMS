import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { AlertCircle, Award, BookOpen, CalendarPlus, CheckCircle2, Clock, Edit3, GraduationCap, Lightbulb, MessageSquare } from 'lucide-react'
import eventService from '../services/eventService'
import publicationService from '../services/publicationService'
import patentService from '../services/patentService'
import facultyAchievementService from '../services/facultyAchievementService'
import analyticsService from '../services/analyticsService'
import EventStats from '../components/Analytics/EventStats'
import NewsletterStats from '../components/Analytics/NewsletterStats'
import UserActivityChart from '../components/Analytics/UserActivityChart'
import ActivityRevisionModal from '../components/events/ActivityRevisionModal'
import usePermissions from '../hooks/usePermissions'
import { PERMISSIONS } from '../config/permissions'
import { compareSubmissionOrder } from '../config/reportWizardSteps'
import { formatDate, formatDateLong, formatRelativeTimeCompact } from '../utils/date'

const ROLE_LABELS = {
  SUPER_ADMIN: 'Admin',
  COORDINATOR: 'Coordinator',
  FACULTY: 'Faculty',
  GUEST: 'Guest',
}

const STATUS_STYLES = {
  DRAFT: 'bg-[#F2F6FC] text-[#475569] border border-[#DCE5F2]',
  SUBMITTED: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
  UNDER_REVIEW: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
  APPROVED: 'bg-[#ECFDF5] text-[#0F766E] border border-[#A7F3D0]',
  REJECTED: 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]',
  PUBLISHED: 'bg-[#EEF2FF] text-[#1E3A8A] border border-[#C7D2FE]',
}

const ITEM_LABELS = {
  event: 'Event',
  publication: 'Publication',
  patent: 'Patent',
  achievement: 'Achievement',
}

// Loads a list, or an empty one if the service has no getAll or the call fails,
// so one missing list never breaks the whole dashboard.
const safeList = async (service, filters, limit) => {
  try {
    if (typeof service?.getAll !== 'function') return { data: [] }
    return await service.getAll(filters, 1, limit)
  } catch (err) {
    return { data: [] }
  }
}

export default function DashboardHome() {
  const user = useSelector((state) => state.auth?.user)
  const roleLabel = ROLE_LABELS[user?.role]
  const { can, canAccessScope } = usePermissions()
  const canViewAnalytics = can(PERMISSIONS.ANALYTICS_VIEW)
  const canApprove = can(PERMISSIONS.EVENTS_APPROVE)
  const canCreate = can(PERMISSIONS.EVENTS_CREATE)

  const [activity, setActivity] = useState([])
  const [facultyActiveItems, setFacultyActiveItems] = useState([])
  const [revisingItem, setRevisingItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [pendingReviewCount, setPendingReviewCount] = useState(0)
  const [days, setDays] = useState(30)
  const [reloadTrigger, setReloadTrigger] = useState(0)

  const isFaculty = user?.role === 'FACULTY'

  const getFeedback = (item) => {
    if (Array.isArray(item.approvalHistory)) {
      const list = item.approvalHistory.filter((h) => h.action === 'REJECTED' || h.feedback)
      if (list.length > 0) return list[list.length - 1].feedback || ''
    }
    return item.feedback || ''
  }

  useEffect(() => {
    let cancelled = false

    async function loadRecentActivity() {
      try {
        setLoading(true)
        setError('')

        const [eventsRes, pubsRes, patentsRes, achievementsRes] = await Promise.all([
          eventService.getAll({}, 1, 20),
          publicationService.getAll({}, 1, 20),
          safeList(patentService, {}, 20),
          safeList(facultyAchievementService, {}, 20),
        ])

        const events = (eventsRes.data || []).map((e) => ({ ...e, itemType: 'event' }))
        const pubs = (pubsRes.data || []).map((p) => ({ ...p, itemType: 'publication' }))
        const patents = (patentsRes.data || []).map((p) => ({ ...p, itemType: 'patent' }))
        const achievements = (achievementsRes.data || []).map((a) => ({ ...a, itemType: 'achievement' }))

        const isReviewer = can(PERMISSIONS.EVENTS_APPROVE)
        const currentUserId = String(user?._id || user?.id || '')

        // For Faculty: explicitly fetch REJECTED and SUBMITTED items (up to 100 each)
        // so older or numerous items aren't hidden behind newer approved department events.
        let activeForFaculty = []
        if (isFaculty) {
          const [rejEv, rejPub, rejPat, rejAch, subEv, subPub, subPat, subAch] = await Promise.all([
            safeList(eventService, { status: 'REJECTED' }, 100),
            safeList(publicationService, { status: 'REJECTED' }, 100),
            safeList(patentService, { status: 'REJECTED' }, 100),
            safeList(facultyAchievementService, { status: 'REJECTED' }, 100),
            safeList(eventService, { status: 'SUBMITTED' }, 100),
            safeList(publicationService, { status: 'SUBMITTED' }, 100),
            safeList(patentService, { status: 'SUBMITTED' }, 100),
            safeList(facultyAchievementService, { status: 'SUBMITTED' }, 100),
          ])

          const allPendingOrReturned = [
            ...(rejEv.data || []).map((e) => ({ ...e, itemType: 'event' })),
            ...(rejPub.data || []).map((p) => ({ ...p, itemType: 'publication' })),
            ...(rejPat.data || []).map((p) => ({ ...p, itemType: 'patent' })),
            ...(rejAch.data || []).map((a) => ({ ...a, itemType: 'achievement' })),
            ...(subEv.data || []).map((e) => ({ ...e, itemType: 'event' })),
            ...(subPub.data || []).map((p) => ({ ...p, itemType: 'publication' })),
            ...(subPat.data || []).map((p) => ({ ...p, itemType: 'patent' })),
            ...(subAch.data || []).map((a) => ({ ...a, itemType: 'achievement' })),
          ]

          activeForFaculty = allPendingOrReturned
            .filter((item) => {
              const ownerId = item.createdBy?._id || item.createdBy || item.submittedBy?._id || item.submittedBy
              return String(ownerId || '') === currentUserId
            })
            .sort((a, b) => {
              const aRej = a.status === 'REJECTED' ? 0 : 1
              const bRej = b.status === 'REJECTED' ? 0 : 1
              if (aRej !== bRej) return aRej - bRej
              return compareSubmissionOrder(a, b)
            })
        }

        const scoped = [...events, ...pubs, ...patents, ...achievements].filter((item) => {
          if (isReviewer) {
            return canAccessScope({
              departmentId: item.department?._id || item.department,
              clusterId: item.cluster,
              sectionId: item.section,
            })
          }
          const ownerId = item.createdBy?._id || item.createdBy || item.submittedBy?._id || item.submittedBy
          return String(ownerId || '') === currentUserId && !['APPROVED', 'PUBLISHED'].includes(item.status)
        })

        const sorted = scoped.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

        if (!cancelled) {
          setActivity(sorted.slice(0, 5))
          if (isFaculty) {
            setFacultyActiveItems(activeForFaculty)
          }
        }
      } catch (err) {
        if (!cancelled) setError('Could not load recent activity.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    async function loadPendingReview() {
      if (!can(PERMISSIONS.EVENTS_APPROVE)) return
      try {
        const lists = await Promise.all([
          eventService.getAll({ status: 'SUBMITTED' }, 1, 100),
          publicationService.getAll({ status: 'SUBMITTED' }, 1, 100),
          safeList(patentService, { status: 'SUBMITTED' }, 100),
          safeList(facultyAchievementService, { status: 'SUBMITTED' }, 100),
        ])
        const count = lists
          .flatMap((res) => res.data || [])
          .filter((item) =>
            canAccessScope({
              departmentId: item.department?._id || item.department,
              clusterId: item.cluster,
              sectionId: item.section,
            })
          ).length
        if (!cancelled) setPendingReviewCount(count)
      } catch (err) {
        // non-fatal
      }
    }

    async function loadStats() {
      try {
        setStatsLoading(true)
        if (canViewAnalytics) {
          const res = await analyticsService.getDashboard(days)
          if (cancelled) return
          setStats({
            total: res.data.events.total,
            approved: res.data.events.approved,
            pending: res.data.events.pending,
            newsletters: res.data.newsletters.published,
          })
          setAnalytics(res.data)
        } else {
          const lists = await Promise.all([
            safeList(eventService, {}, 100),
            safeList(publicationService, {}, 100),
            safeList(patentService, {}, 100),
            safeList(facultyAchievementService, {}, 100),
          ])
          if (cancelled) return
          const mine = lists.flatMap((res) => res.data || []).filter((item) => {
            const ownerId =
              item.createdBy?._id ||
              item.createdBy ||
              item.submittedBy?._id ||
              item.submittedBy
            return String(ownerId || '') === String(user?._id || user?.id || '')
          })
          setStats({
            total: mine.length,
            approved: mine.filter((e) => e.status === 'APPROVED' || e.status === 'PUBLISHED').length,
            pending: mine.filter((e) => e.status === 'SUBMITTED' || e.status === 'UNDER_REVIEW').length,
            drafts: mine.filter((e) => e.status === 'DRAFT').length,
          })
        }
      } catch (err) {
        // non-fatal — dashboard still works without stats
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }

    loadRecentActivity()
    loadStats()
    loadPendingReview()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, reloadTrigger])

  useEffect(() => {
    const onUpdated = () => setReloadTrigger((t) => t + 1)
    window.addEventListener('cnms:submissions-updated', onUpdated)
    return () => window.removeEventListener('cnms:submissions-updated', onUpdated)
  }, [])

  const getActivityPerson = (item) => {
    if (item.itemType === 'event' && item.organizerName) return item.organizerName

    const person = item.submittedBy || item.createdBy
    if (!person || typeof person !== 'object') return ''

    const fullName = [person.firstName, person.lastName].filter(Boolean).join(' ')
    return fullName || person.name || person.email || ''
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          {user?.role !== 'SUPER_ADMIN' && (
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#8F6317] font-bold mb-2">
              {formatDateLong()}
            </p>
          )}

          <h1 className="font-serif font-semibold text-3xl sm:text-4xl text-[#0B152B] tracking-tight mb-1">
            Welcome back{user?.firstName ? `, ${user.firstName}` : ''}
          </h1>
          {roleLabel && (
            <p className="text-[#475569] text-sm">
              Signed in as <span className="font-semibold text-[#1E3A8A]">{roleLabel}</span>
              {user?.department?.name && <> &middot; {user.department.name}</>}
            </p>
          )}
          {user?.role === 'COORDINATOR' && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                to="/approvals"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#D4A037] focus:ring-offset-2"
              >
                <CheckCircle2 size={16} className="text-[#FDE68A]" />
                Review submissions
              </Link>
              <Link
                to="/reports"
                className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B152B] transition-colors hover:border-[#2563EB] hover:bg-[#F2F6FC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
              >
                <CalendarPlus size={16} className="text-[#1E3A8A]" />
                Prepare cluster report
              </Link>
            </div>
          )}
        </div>

        {canApprove && pendingReviewCount > 0 && (
          <Link
            to="/approvals"
            className="inline-flex items-center gap-4 rounded-2xl border border-[#F4DBA3] bg-[#FFFBF2] px-4 py-3 text-[#0B152B] shadow-2xs transition-colors hover:border-[#D4A037] hover:bg-[#FFF7E2]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4A037]/20 text-lg font-bold text-[#8F6317]">
              {pendingReviewCount}
            </span>
            <span>
              <span className="block text-sm font-semibold">
                Item{pendingReviewCount !== 1 ? 's' : ''} awaiting review
              </span>
              <span className="mt-0.5 block text-xs text-[#64748B]">Open approval queue &rarr;</span>
            </span>
          </Link>
        )}
      </div>

      {isFaculty && (
        <section aria-labelledby="faculty-actions-heading" className="rounded-2xl border border-[#DCE5F2] bg-white p-5 sm:p-6 shadow-xs">
          <div className="mb-4">
            <h2 id="faculty-actions-heading" className="font-serif text-lg font-semibold text-[#0B152B]">
              Create a submission
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Record an activity or professional achievement for coordinator review.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: 'Monthly report', description: 'Events and department activities', to: '/post', icon: CalendarPlus, iconWrap: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]', hover: 'hover:border-[#D97706]/50 hover:bg-[#FFFDF5]' },
              { label: 'Publication', description: 'Journal, conference, or book', to: '/post-publication', icon: BookOpen, iconWrap: 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4338CA]', hover: 'hover:border-[#4F46E5]/50 hover:bg-[#F7F8FF]' },
              { label: 'Patent', description: 'Filed, published, or granted', to: '/post-patent', icon: Lightbulb, iconWrap: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0D9488]', hover: 'hover:border-[#0D9488]/50 hover:bg-[#F2FCFA]' },
              { label: 'Achievement', description: 'Awards, grants, or certifications', to: '/post-achievement', icon: Award, iconWrap: 'bg-[#FFFBF2] border-[#F4DBA3] text-[#8F6317]', hover: 'hover:border-[#D4A037]/60 hover:bg-[#FFFDF6]' },
              { label: 'Course / certification', description: 'Log professional development', to: '/nptel-courses', icon: GraduationCap, iconWrap: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]', hover: 'hover:border-[#2563EB]/50 hover:bg-[#F5F9FF]' },
            ].map(({ label, description, to, icon: Icon, iconWrap, hover }) => (
              <Link
                key={to}
                to={to}
                className={`group flex min-w-0 items-center gap-3 rounded-xl border border-[#DCE5F2] bg-[#F8FAFD] p-3.5 transition ${hover} focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconWrap} transition group-hover:scale-105`}>
                  <Icon size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#0B152B]">{label}</span>
                  <span className="mt-0.5 block text-xs leading-4 text-[#64748B]">{description}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {canViewAnalytics && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#475569] font-bold">
              Overview
            </p>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="px-3.5 py-1.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#0B152B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last year</option>
            </select>
          </div>
      )}
      {!statsLoading && stats && (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-br from-[#0B152B] via-[#132651] to-[#1E3A8A] rounded-2xl p-5 shadow-sm border border-[#243B6B]">
                <p className="text-[11px] uppercase tracking-wider text-[#FDE68A]/90 font-semibold mb-1">
                  {canViewAnalytics ? 'Total Events' : 'Your Submissions'}
                </p>
                <p className="text-3xl font-serif font-semibold text-white">{stats.total}</p>
              </div>
              <div className="bg-white border border-[#DCE5F2] rounded-2xl p-5 shadow-2xs">
                <p className="text-[11px] uppercase tracking-wider text-[#0F766E] font-bold mb-1">Approved</p>
                <p className="text-3xl font-serif font-semibold text-[#0B152B]">{stats.approved}</p>
              </div>
              <div className="bg-white border border-[#DCE5F2] rounded-2xl p-5 shadow-2xs">
                <p className="text-[11px] uppercase tracking-wider text-[#B45309] font-bold mb-1">Pending</p>
                <p className="text-3xl font-serif font-semibold text-[#0B152B]">{stats.pending}</p>
              </div>
              <div className="bg-white border border-[#DCE5F2] rounded-2xl p-5 shadow-2xs">
                <p className="text-[11px] uppercase tracking-wider text-[#8F6317] font-bold mb-1">
                  {canViewAnalytics ? 'Newsletters' : 'Drafts'}
                </p>
                <p className="text-3xl font-serif font-semibold text-[#0B152B]">
                  {canViewAnalytics ? stats.newsletters : stats.drafts}
                </p>
              </div>
            </div>

            {canViewAnalytics && analytics && (
              <div className="space-y-6 mb-6">
                <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6">
                  <EventStats data={analytics.events} />
                  <NewsletterStats data={analytics.newsletters} />
                </div>
                <UserActivityChart data={analytics.activity} />
              </div>
            )}

            {/* Faculty in-progress submissions and revision requests */}
            {isFaculty && (
              <div className="bg-white border border-[#DCE5F2] rounded-2xl p-6 mb-6 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-serif font-semibold text-lg text-[#0B152B]">
                      Your Submissions in Progress
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Activities awaiting coordinator decision or returned with correction notes. Once accepted, items are archived to the department record.
                    </p>
                  </div>
                  <Link
                    to="/post"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4A037] to-[#E2B75B] text-[#0B152B] text-xs font-bold hover:brightness-105 transition-all inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <CalendarPlus size={14} /> + New Activity
                  </Link>
                </div>

                {facultyActiveItems.length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-[#CBD5E1] bg-[#F8FAFD] rounded-xl space-y-2">
                    <CheckCircle2 size={30} className="mx-auto text-[#0D9488]" />
                    <p className="text-sm font-semibold text-[#0B152B]">All clear!</p>
                    <p className="text-xs text-[#64748B]">
                      You have no pending submissions or requested changes right now. All accepted submissions reside on your coordinator&apos;s side.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] border border-[#DCE5F2] rounded-xl overflow-hidden">
                    {facultyActiveItems.map((item) => {
                      const isEvent = item.itemType === 'event'
                      const title = isEvent ? item.eventName : item.title
                      const isRejected = item.status === 'REJECTED'
                      const feedback = isRejected ? getFeedback(item) : ''

                      return (
                        <div
                          key={item._id}
                          className={`p-4 transition-colors ${
                            isRejected
                              ? 'bg-[#FEF2F2]/60 hover:bg-[#FEF2F2]'
                              : 'bg-white hover:bg-[#F8FAFD]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm text-[#0B152B] truncate">
                                  {title}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#EEF2FF] text-[#1E3A8A]">
                                  {ITEM_LABELS[item.itemType] || 'Activity'}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                    isRejected
                                      ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                                      : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                                  }`}
                                >
                                  {isRejected ? 'Changes Requested' : 'Awaiting Coordinator Review'}
                                </span>
                              </div>

                              <p className="text-xs text-[#64748B] mt-1">
                                Submitted on {formatDate(item.createdAt)}
                                {item.eventDate && ` · Event Date: ${formatDate(item.eventDate)}`}
                              </p>

                              {isRejected && (
                                <div className="mt-3 p-3 rounded-xl bg-white border border-[#FECACA] space-y-1">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#B91C1C]">
                                    <MessageSquare size={13} />
                                    Coordinator&apos;s Correction Note:
                                  </div>
                                  <p className="text-xs text-[#991B1B] whitespace-pre-wrap">
                                    {feedback || 'Please update the activity details and resubmit.'}
                                  </p>
                                </div>
                              )}
                            </div>

                            <div className="shrink-0 flex items-center gap-2">
                              {isRejected ? (
                                <button
                                  type="button"
                                  onClick={() => setRevisingItem(item)}
                                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] text-white text-xs font-bold hover:from-[#132651] hover:to-[#2563EB] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                                >
                                  <Edit3 size={13} /> Revise & Resubmit
                                </button>
                              ) : (
                                <span className="text-xs text-[#64748B] flex items-center gap-1">
                                  <Clock size={13} /> In review
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Status breakdown */}
            <div className="bg-white border border-[#DCE5F2] rounded-2xl p-6 shadow-2xs">
              <p className="text-[11px] uppercase tracking-[0.15em] text-[#64748B] font-bold mb-5">
                {canViewAnalytics ? 'Submission Status' : 'Your Submission Status'}
              </p>
              {(() => {
                const total = stats.total || 0
                const approvedPct = total ? Math.round((stats.approved / total) * 100) : 0
                const pendingPct = total ? Math.round((stats.pending / total) * 100) : 0
                const otherPct = Math.max(0, 100 - approvedPct - pendingPct)
                return (
                  <>
                    <div className="w-full h-3 rounded-full overflow-hidden bg-[#F2F6FC] flex mb-5">
                      {approvedPct > 0 && (
                        <div className="h-full bg-[#0D9488]" style={{ width: `${approvedPct}%` }} />
                      )}
                      {pendingPct > 0 && (
                        <div className="h-full bg-[#D97706]" style={{ width: `${pendingPct}%` }} />
                      )}
                      {otherPct > 0 && (
                        <div className="h-full bg-[#CBD5E1]" style={{ width: `${otherPct}%` }} />
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488] shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-[#0B152B]">{stats.approved}</p>
                          <p className="text-xs text-[#64748B]">Approved</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-[#0B152B]">{stats.pending}</p>
                          <p className="text-xs text-[#64748B]">Pending</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1] shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-[#0B152B]">
                            {canViewAnalytics ? stats.newsletters : stats.drafts}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {canViewAnalytics ? 'Newsletters' : 'Drafts'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
      )}

      <section aria-labelledby="recent-activity-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="recent-activity-heading" className="font-serif text-lg font-semibold text-[#0B152B]">
              Recent Activity
            </h2>
            <p className="text-sm text-[#475569]">The latest submissions and status changes.</p>
          </div>
          {canApprove && (
            <Link to="/approvals" className="text-sm font-bold text-[#1E3A8A] hover:text-[#2563EB]">
              Open approvals &rarr;
            </Link>
          )}
        </div>

        {loading && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-[#DCE5F2] rounded-2xl p-4 space-y-2">
                <div className="h-3.5 w-2/3 bg-[#E2E8F0] rounded animate-pulse" />
                <div className="h-2.5 w-1/2 bg-[#F2F6FC] rounded animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="bg-white border border-[#FECACA] rounded-2xl p-5 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {!loading && !error && activity.length === 0 && (
          <div className="bg-white border border-dashed border-[#CBD5E1] rounded-2xl p-5 text-sm text-[#64748B]">
            Nothing to show yet. Approvals, published newsletters, and event
            updates will appear here as they happen.
          </div>
        )}

        {!loading && !error && activity.length > 0 && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {activity.map((item) => {
              const isEvent = item.itemType === 'event'
              const title = isEvent ? item.eventName : item.title
              const link =
                item.itemType === 'publication'
                  ? `/publications/${item._id}`
                  : isEvent
                    ? `/events/${item._id}`
                    : '/approvals'
              const who = getActivityPerson(item)
              return (
                <Link
                  key={item._id}
                  to={link}
                  className="block min-w-0 bg-white border border-[#DCE5F2] rounded-2xl p-4 hover:border-[#2563EB] hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-[#0B152B] truncate">{title}</span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0 ${
                        STATUS_STYLES[item.status] || 'bg-[#F2F6FC] text-[#475569]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    {ITEM_LABELS[item.itemType]}
                    {who && <> &middot; {who}</>}
                    {' '}&middot; {formatRelativeTimeCompact(item.createdAt)}
                  </p>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {revisingItem && (
        <ActivityRevisionModal
          item={revisingItem}
          onClose={() => setRevisingItem(null)}
          onResubmitted={() => {
            setRevisingItem(null)
            setReloadTrigger((v) => v + 1)
          }}
        />
      )}
    </div>
  )
}