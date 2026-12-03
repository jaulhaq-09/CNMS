import React, { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import publicationService from '../services/publicationService'
import usePermissions from '../hooks/usePermissions'
import { PERMISSIONS } from '../config/permissions'
import { formatDate, formatDateTime } from '../utils/date'
import { TYPE_LABELS, VENUE_LABELS, buildCitation, normalizeDoi } from '../utils/citation'

const STATUS_STYLES = {
  DRAFT: 'bg-[#F2F6FC] text-[#475569]',
  SUBMITTED: 'bg-[#FFFBEB] text-[#8F6317]',
  APPROVED: 'bg-[#ECFDF5] text-[#0F766E]',
  REJECTED: 'bg-[#FEF2F2] text-[#B91C1C]',
  PUBLISHED: 'bg-[#EFF4FF] text-[#0B152B]',
}

export default function PublicationDetailPage() {
  const { id } = useParams()
  const { can, canAccessScope } = usePermissions()

  const [publication, setPublication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actioning, setActioning] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [feedback, setFeedback] = useState('')

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const response = await publicationService.getById(id)
      setPublication(response.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load this publication.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const canApprove =
    publication &&
    publication.status === 'SUBMITTED' &&
    can(PERMISSIONS.EVENTS_APPROVE) &&
    canAccessScope({
      departmentId: publication.department?._id || publication.department,
      clusterId: publication.cluster,
      sectionId: publication.section,
    })

  const handleApprove = async () => {
    setActioning(true)
    try {
      await publicationService.approve(id)
      toast.success('Publication approved')
      await load()
    } catch (err) {
      const message = err.response?.data?.message || 'Could not approve this publication.'
      setError(message)
      toast.error(message)
    } finally {
      setActioning(false)
    }
  }

  const handleReject = async () => {
    if (!feedback.trim()) {
      setError('Feedback is required to reject a publication.')
      return
    }
    setActioning(true)
    try {
      await publicationService.reject(id, feedback)
      toast.success('Publication rejected')
      setRejecting(false)
      setFeedback('')
      await load()
    } catch (err) {
      const message = err.response?.data?.message || 'Could not reject this publication.'
      setError(message)
      toast.error(message)
    } finally {
      setActioning(false)
    }
  }

  if (loading) return <p className="text-sm text-[#475569]">Loading publication...</p>
  if (error && !publication) {
    return (
      <div className="bg-white border border-[#DCE5F2] rounded-lg p-5 text-sm text-[#B91C1C]">
        {error}
      </div>
    )
  }
  if (!publication) return null

  const extraFields = [
    ['Year', publication.publicationYear],
    ['Publication date', publication.publicationDate ? formatDate(publication.publicationDate) : ''],
    ['Volume', publication.volume],
    ['Issue', publication.issue],
    ['Pages', publication.pages],
    ['Electronic ISSN', publication.issn],
    ['Indexing quartile', publication.indexingQuartile],
    ['Publisher', publication.publisher],
    ['Editors', publication.editors],
    ['Edition', publication.edition],
    ['ISBN', publication.isbn],
  ].filter(([, value]) => value)
  const citation = buildCitation(publication)

  return (
    <div className="space-y-6">
      <Link to="/publications" className="text-sm text-[#475569] hover:text-[#0B152B]">
        &larr; Back to publications
      </Link>

      {error && <p className="text-sm text-[#B91C1C]">{error}</p>}

      <div className="bg-white border border-[#DCE5F2] rounded-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-serif font-semibold text-2xl text-[#0B152B]">
              {publication.title}
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              {publication.authors?.join(', ')}
            </p>
          </div>
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium ${
              STATUS_STYLES[publication.status] || 'bg-[#F2F6FC] text-[#475569]'
            }`}
          >
            {publication.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6 text-sm">
          <div>
            <p className="text-[#475569]">Type</p>
            <p className="text-[#0B152B] font-medium">
              {TYPE_LABELS[publication.publicationType] || publication.publicationType}
            </p>
          </div>
          {publication.publicationType !== 'BOOK' && (
            <div>
              <p className="text-[#475569]">
                {VENUE_LABELS[publication.publicationType] || 'Venue'}
              </p>
              <p className="text-[#0B152B] font-medium">{publication.venueName || '—'}</p>
            </div>
          )}
          {extraFields.map(([label, value]) => (
            <div key={label}>
              <p className="text-[#475569]">{label}</p>
              <p className="text-[#0B152B] font-medium">{value}</p>
            </div>
          ))}
          {publication.doi && (
            <div>
              <p className="text-[#475569]">DOI</p>
              <a
                href={normalizeDoi(publication.doi) || publication.doi}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C9962C] font-medium hover:underline break-all"
              >
                {publication.doi}
              </a>
            </div>
          )}
          <div>
            <p className="text-[#475569]">Indexing</p>
            <p className="text-[#0B152B] font-medium">
              {publication.indexing?.length > 0 ? publication.indexing.join(', ') : '—'}
            </p>
          </div>
          {publication.publicationType === 'CONFERENCE' && (
            <>
              <div>
                <p className="text-[#475569]">Conference Dates</p>
                <p className="text-[#0B152B] font-medium">
                  {publication.conferenceStartDate ? formatDate(publication.conferenceStartDate) : '—'}
                  {publication.conferenceEndDate && ` – ${formatDate(publication.conferenceEndDate)}`}
                </p>
              </div>
              <div>
                <p className="text-[#475569]">Venue / Location</p>
                <p className="text-[#0B152B] font-medium">{publication.conferenceVenue || '—'}</p>
              </div>
            </>
          )}
          <div>
            <p className="text-[#475569]">Department</p>
            <p className="text-[#0B152B] font-medium">{publication.department?.name || '—'}</p>
          </div>
          <div>
            <p className="text-[#475569]">Submitted By</p>
            <p className="text-[#0B152B] font-medium">
              {publication.submittedBy
                ? `${publication.submittedBy.firstName} ${publication.submittedBy.lastName}`
                : '—'}
            </p>
          </div>
        </div>

        {citation && (
          <div className="mt-6 rounded-lg border border-[#C9962C]/30 bg-[#FFFBF2] p-4">
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#8F6317] font-semibold mb-1.5">
              Citation (as it appears in the report)
            </p>
            <p className="text-sm text-[#0B152B] leading-relaxed">{citation}</p>
          </div>
        )}

        {canApprove && (
          <div className="mt-6 pt-6 border-t border-[#DCE5F2]">
            {rejecting ? (
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Explain why this publication is being rejected..."
                  className="w-full px-3 py-2 rounded-md border border-[#DCE5F2] text-sm focus:outline-none focus:border-[#C9962C]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={actioning}
                    onClick={handleReject}
                    className="px-4 py-2 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    {actioning ? 'Rejecting...' : 'Confirm reject'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejecting(false)
                      setFeedback('')
                    }}
                    className="px-4 py-2 rounded-md border border-[#DCE5F2] text-sm text-[#475569] hover:bg-[#F2F6FC]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={actioning}
                  onClick={handleApprove}
                  className="px-4 py-2 rounded-md bg-[#0B152B] text-white text-sm font-medium hover:bg-[#1E3A8A] disabled:opacity-50"
                >
                  {actioning ? 'Approving...' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="px-4 py-2 rounded-md border border-[#DCE5F2] text-sm text-[#475569] hover:bg-[#F2F6FC]"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {publication.approvalHistory?.length > 0 && (
        <div className="bg-white border border-[#DCE5F2] rounded-lg p-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#475569] font-semibold mb-4">
            Approval History
          </p>
          <div className="space-y-4">
            {publication.approvalHistory.map((entry, idx) => (
              <div key={idx} className="text-sm border-l-2 border-[#DCE5F2] pl-4">
                <p className="text-[#0B152B] font-medium">
                  {entry.action}
                  {entry.approver && (
                    <span className="text-[#475569] font-normal">
                      {' '}
                      by {entry.approver.firstName} {entry.approver.lastName}
                    </span>
                  )}
                </p>
                {entry.feedback && <p className="text-[#475569] mt-0.5">{entry.feedback}</p>}
                <p className="text-[#94A3B8] text-xs mt-0.5">
                  {formatDateTime(entry.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
