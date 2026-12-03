import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import AdminNewsletterSettingsPanel from '../report/AdminNewsletterSettingsPanel'

export default function InstituteSettingsPanel({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Institute & Newsletter Format Settings"
    >
      <button
        type="button"
        aria-label="Close settings"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-xs"
      />

      <div className="relative w-full max-w-4xl h-full bg-[#F2F6FC] shadow-2xl flex flex-col animate-[fadeInUp_0.2s_ease-out]">
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-white border-b border-[#DCE5F2] shrink-0">
          <div>
            <h2 className="font-sans font-semibold text-xl text-[#0B152B]">
              Institute &amp; Newsletter Format Settings
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Customize front &amp; last pages, cover theme, volume/issue numbering, branding, and editorial board.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#475569] hover:bg-[#F2F6FC] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <AdminNewsletterSettingsPanel embedded />
        </div>
      </div>
    </div>,
    document.body
  )
}
