import React from 'react'
import { Outlet, Link } from 'react-router-dom'
import { ArrowLeft, BookOpen, Layers, ShieldCheck } from 'lucide-react'
import { BMS_LOGO_DATA_URL } from '../assets/coverAssets'
import jubileeBadge from '../assets/bmsit-25-years.png'
import campusBg from '../assets/college-campus-bg.jpg'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex bg-[#F2F6FC] font-sans text-[#0B152B] selection:bg-[#D4A037]/25">
      {/* Branded Left Showcase — Campus Architectural Scrim + Royal Sapphire & Gold */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0B152B]">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-[1.03] pointer-events-none"
          style={{ backgroundImage: `url(${campusBg})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(155deg, rgba(11, 21, 43, 0.92) 0%, rgba(19, 38, 81, 0.84) 55%, rgba(9, 18, 36, 0.95) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 22% 28%, rgba(212, 160, 55, 0.2) 0%, transparent 60%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col justify-between p-11 xl:p-12 w-full">
          {/* Official Hybrid BMSIT&M Lockup */}
          <Link to="/" className="flex items-center gap-3 w-fit group">
            <img
              src={BMS_LOGO_DATA_URL}
              alt="BMS Crest"
              className="h-12 w-12 rounded-full bg-white p-0.5 object-contain shadow-md ring-2 ring-[#D4A037]/60 group-hover:ring-[#FDE68A] transition-all"
            />
            <div className="leading-tight">
              <p className="font-serif font-semibold text-xl text-white tracking-wide">
                BMSIT&amp;M <span className="text-[#FDE68A]">Pulse</span>
              </p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-slate-300 font-semibold">
                College Newsletter Management System
              </p>
            </div>
            <img
              src={jubileeBadge}
              alt="25 Years of Excellence"
              className="h-11 w-11 object-contain bg-white rounded-full p-0.5 shadow-md ml-1 border border-[#D4A037]/60"
            />
          </Link>

          <div className="space-y-6 max-w-md">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/20 text-[11px] font-semibold tracking-wider text-[#FDE68A] uppercase"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#E2B75B]" />
              <span>Official Academic Publishing Suite</span>
            </div>

            <h1 className="font-serif font-semibold text-4xl xl:text-[42px] text-white leading-[1.15] tracking-tight">
              From Campus Milestones to{' '}
              <span className="text-[#FDE68A]">Print-Ready Editions</span>
            </h1>

            <p className="text-slate-200/90 text-sm leading-relaxed">
              Submit faculty publications, curate cluster Momentum reports, and consolidate BMSIT&amp;M monthly newsletters in one unified workspace.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1 text-xs font-semibold">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-indigo-200"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.07)' }}
              >
                <BookOpen size={13} className="text-indigo-300" /> Faculty Portal
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-[#FDE68A]"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.07)' }}
              >
                <Layers size={13} className="text-[#E2B75B]" /> Coordinator Review
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-emerald-200"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.07)' }}
              >
                <ShieldCheck size={13} className="text-emerald-300" /> Central Admin
              </span>
            </div>
          </div>

          <p className="text-slate-400 text-xs">
            &copy; {new Date().getFullYear()} BMS Institute of Technology &amp; Management &bull; Yelahanka, Bengaluru
          </p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 relative">
        <div className="w-full max-w-md">
          <div className="lg:hidden text-center mb-7">
            <Link to="/" className="inline-flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-2.5">
                <img
                  src={BMS_LOGO_DATA_URL}
                  alt="BMS Crest"
                  className="h-12 w-12 rounded-full bg-white p-0.5 object-contain shadow-sm ring-2 ring-[#D4A037]/50"
                />
                <img
                  src={jubileeBadge}
                  alt="25 Years"
                  className="h-11 w-11 object-contain"
                />
              </div>
              <span className="font-serif font-semibold text-2xl text-[#0B152B] tracking-tight">
                BMSIT&amp;M <span className="text-[#1E3A8A]">Pulse</span>
              </span>
              <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#8F6317] font-bold">
                College Newsletter Portal
              </span>
            </Link>
          </div>

          <div className="bg-white border border-[#DCE5F2] rounded-2xl shadow-xl shadow-[#0B152B]/10 overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-[#D4A037] to-[#0D9488]" />
            <div className="p-7 sm:p-9">
              <Outlet />
            </div>
          </div>

          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center gap-1.5 w-full text-sm font-semibold text-[#475569] hover:text-[#1E3A8A] transition-colors group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
            Back to Campus Pulse home
          </Link>
        </div>
      </div>
    </div>
  )
}
