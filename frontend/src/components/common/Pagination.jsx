import React from 'react'

export default function Pagination({ currentPage, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null

  const pages = []
  const maxButtons = 5
  let start = Math.max(1, currentPage - Math.floor(maxButtons / 2))
  let end = Math.min(totalPages, start + maxButtons - 1)
  start = Math.max(1, end - maxButtons + 1)

  for (let p = start; p <= end; p++) pages.push(p)

  return (
    <div className="flex items-center justify-center gap-1 pt-2">
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3 py-1.5 rounded-md border border-[#DCE5F2] text-sm text-[#475569] hover:bg-[#F2F6FC] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Prev
      </button>

      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            className="w-9 h-9 rounded-md text-sm text-[#475569] hover:bg-[#F2F6FC]"
          >
            1
          </button>
          {start > 2 && <span className="text-[#94A3B8] px-1">…</span>}
        </>
      )}

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          className={`w-9 h-9 rounded-md text-sm font-medium ${
            p === currentPage
              ? 'bg-[#0B152B] text-white'
              : 'text-[#475569] hover:bg-[#F2F6FC]'
          }`}
        >
          {p}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="text-[#94A3B8] px-1">…</span>}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            className="w-9 h-9 rounded-md text-sm text-[#475569] hover:bg-[#F2F6FC]"
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="px-3 py-1.5 rounded-md border border-[#DCE5F2] text-sm text-[#475569] hover:bg-[#F2F6FC] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Next
      </button>
    </div>
  )
}