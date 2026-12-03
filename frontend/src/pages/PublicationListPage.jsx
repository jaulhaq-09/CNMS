import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import publicationService from '../services/publicationService'
import Pagination from '../components/common/Pagination'
import { TYPE_LABELS } from '../utils/citation'
import toast from 'react-hot-toast'
import exportService from '../services/exportService'
import usePermissions from '../hooks/usePermissions'
import { PERMISSIONS } from '../config/permissions'
import PageHeader from '../components/common/PageHeader'

const STATUS_STYLES = {
  DRAFT: 'bg-[#F2F6FC] text-[#475569]',
  SUBMITTED: 'bg-[#FFFBEB] text-[#8F6317]',
  APPROVED: 'bg-[#ECFDF5] text-[#0F766E]',
  REJECTED: 'bg-[#FEF2F2] text-[#B91C1C]',
  PUBLISHED: 'bg-[#EFF4FF] text-[#0B152B]',
}

export default function PublicationListPage() {
  const [publications, setPublications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ totalPages: 1 })
  const [exporting, setExporting] = useState(false)
  const { can } = usePermissions()
  const canExport = can(PERMISSIONS.EXPORT_VIEW)

  const load = useCallback(
    async (pageNum = 1) => {
      try {
        setLoading(true)
        setError('')
        const filters = statusFilter ? { status: statusFilter } : {}
        const response = await publicationService.getAll(filters, pageNum, 10)
        setPublications(response.data)
        setPagination({ totalPages: response.pagination?.totalPages || 1 })
        setPage(pageNum)
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load publications.')
      } finally {
        setLoading(false)
      }
    },
    [statusFilter]
  )

  useEffect(() => {
    load(1)
  }, [load])

  const handleExport = async () => {
    try {
      setExporting(true)
      const filters = statusFilter ? { status: statusFilter } : {}
      const response = await exportService.exportPublications(filters, 'EXCEL')
      exportService.downloadFile(response.data, `publications_${Date.now()}.xlsx`)
      toast.success('Publications exported')
    } catch (err) {
      toast.error('Could not export publications.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Publications"
        description="Journal papers, conference papers, book chapters and books submitted across departments."
      >
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-sm bg-white text-[#0B152B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          >
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          {canExport && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              title="Download these publications as an Excel file"
              className="text-sm font-semibold px-4 py-2 rounded-xl border border-[#D4A037] bg-[#FFFBF2] text-[#8F6317] hover:bg-[#FFF7E2] disabled:opacity-60 cursor-pointer"
            >
              {exporting ? 'Exporting…' : 'Export Excel'}
            </button>
          )}
      </PageHeader>

      {error && <p className="text-sm text-[#B91C1C]">{error}</p>}

      {loading ? (
        <div className="bg-white border border-[#DCE5F2] rounded-2xl divide-y divide-[#DCE5F2]">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 space-y-2">
              <div className="h-3.5 w-1/2 bg-[#F2F6FC] rounded animate-pulse" />
              <div className="h-2.5 w-1/3 bg-[#F2F6FC] rounded animate-pulse" />
            </div>
          ))}
        </div>
      ) : publications.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CBD5E1] rounded-2xl p-10 text-center">
          <p className="text-sm text-[#475569]">No publications found.</p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE5F2] rounded-2xl divide-y divide-[#DCE5F2] shadow-2xs overflow-hidden">
          {publications.map((pub) => (
            <Link
              key={pub._id}
              to={`/publications/${pub._id}`}
              className="block p-4 hover:bg-[#F2F6FC] hover:pl-5 transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm font-medium text-[#0B152B]">{pub.title}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#F2F6FC] text-[#475569]">
                    {TYPE_LABELS[pub.publicationType] || pub.publicationType}
                  </span>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                      STATUS_STYLES[pub.status] || 'bg-[#F2F6FC] text-[#475569]'
                    }`}
                  >
                    {pub.status}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#475569]">
                {pub.venueName || pub.publisher || '—'} &middot; {pub.department?.name || 'Unknown department'}
                {pub.authors?.length > 0 && <> &middot; {pub.authors.join(', ')}</>}
              </p>
            </Link>
          ))}
        </div>
      )}

      <Pagination currentPage={page} totalPages={pagination.totalPages} onPageChange={(p) => load(p)} />
    </div>
  )
}