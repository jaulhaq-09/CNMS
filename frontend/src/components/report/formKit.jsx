import React from 'react'

export const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-sm text-[#0B152B] placeholder:text-[#94A3B8] bg-[#F8FAFD] focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
      : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-[#2563EB]/20'
  }`

export function Field({ label, htmlFor, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-xs font-bold uppercase tracking-wider text-[#334155] mb-1.5">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-[#B91C1C] mt-1 font-medium">{error}</p>
      ) : (
        hint && <p className="text-xs text-[#64748B] mt-1">{hint}</p>
      )}
    </div>
  )
}

export function Section({ title, subtitle, children }) {
  return (
    <section className="bg-white border border-[#DCE5F2] rounded-2xl p-5 sm:p-6 shadow-2xs">
      <div className="mb-4 pb-3 border-b border-[#EDF2F9]">
        <h3 className="font-serif text-base font-semibold text-[#0B152B]">{title}</h3>
        {subtitle && <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}