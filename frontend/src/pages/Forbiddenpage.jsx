import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F2F6FC] px-6 font-sans">
      <div className="bg-white rounded-2xl border border-[#DCE5F2] shadow-xl shadow-[#0B152B]/10 max-w-md w-full overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-[#D4A037] to-[#C02026]" />
        <div className="p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FFFBF2] border border-[#F4DBA3] text-[#8F6317] flex items-center justify-center mx-auto mb-5">
            <ShieldAlert size={28} />
          </div>
          <h1 className="font-serif font-semibold text-3xl text-[#0B152B] mb-3">
            Access restricted
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed mb-7">
            Your role doesn&apos;t have permission to view this page. If you think this is a mistake, reach out to your department coordinator or central administrator.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] text-white text-sm font-bold shadow-md transition-all"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
