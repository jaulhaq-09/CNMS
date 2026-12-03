import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck } from 'lucide-react'

export default function RegistrationInfoPage() {
  return (
    <div className="mx-auto w-full max-w-sm text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E3A8A] shadow-2xs">
        <ShieldCheck size={28} aria-hidden="true" />
      </div>
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8F6317]">
        Account Access
      </p>
      <h1 className="font-serif text-2xl font-bold tracking-tight text-[#0B152B]">
        Managed by Central Administration
      </h1>
      <p className="mt-3 text-sm leading-6 text-[#475569]">
        CNMS accounts are provisioned by your college administrator so each account carries the verified department, cluster, and role permissions. Reach out to your coordinator or admin to receive onboarding credentials.
      </p>
      <Link
        to="/login"
        className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B152B] to-[#1E3A8A] hover:from-[#132651] hover:to-[#2563EB] px-4 py-3 text-sm font-bold text-white shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-[#D4A037] focus:ring-offset-2"
      >
        <span>Return to Sign In</span>
        <ArrowRight size={15} className="text-[#FDE68A]" />
      </Link>
    </div>
  )
}
