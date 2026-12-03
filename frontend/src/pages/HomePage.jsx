import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  Menu,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { BMS_LOGO_DATA_URL } from '../assets/coverAssets'
import jubileeBadge from '../assets/bmsit-25-years.png'
import campusBg from '../assets/college-campus-bg.jpg'
import NewsletterFlipBook from '../components/home/NewsletterFlipBook'
import LiveNewsletterPlayground from '../components/home/LiveNewsletterPlayground'
import {
  EditorialSpotlight,
  HomepageFaqAccordion,
  SilverJubileeTimeline,
} from '../components/home/HomepageShowcaseSections'
import useScrollReveal from '../hooks/useScrollReveal'

const IMPACT_METRICS = [
  {
    target: 15,
    suffix: '',
    label: 'Momentum Sections',
    sub: 'Standardized newsletter index',
    icon: BookOpen,
    accent: 'text-[#4F46E5]',
    cardClass: 'bg-[#F5F7FF] border-[#DCE4FF]',
    iconBg: 'bg-white border-[#C7D2FE]',
  },
  {
    target: 10,
    suffix: '+',
    label: 'Academic Departments',
    sub: 'Across 5 faculty clusters',
    icon: Building2,
    accent: 'text-[#B45309]',
    cardClass: 'bg-[#FFFBF2] border-[#F6E4BE]',
    iconBg: 'bg-white border-[#F4DBA3]',
  },
  {
    target: 3,
    suffix: '-Tier',
    label: 'Editorial Review',
    sub: 'Faculty • Coordinator • Admin',
    icon: ShieldCheck,
    accent: 'text-[#0D9488]',
    cardClass: 'bg-[#F0FDFA] border-[#CCFBF1]',
    iconBg: 'bg-white border-[#99F6E4]',
  },
  {
    target: null,
    staticValue: 'A4 PDF',
    label: 'Direct Mail Delivery',
    sub: 'Multi-page campus PDF dispatch',
    icon: FileCheck2,
    accent: 'text-[#1E3A8A]',
    cardClass: 'bg-[#F2F6FC] border-[#DCE5F5]',
    iconBg: 'bg-white border-[#BFDBFE]',
  },
]

const EDITION_SECTIONS = [
  { label: 'Editorial & TOC', spread: 1, tag: 'Intro' },
  { label: 'Events & Keynotes', spread: 2, tag: 'Pages 1–2' },
  { label: 'Workshops & Field Visits', spread: 3, tag: 'Pages 3–4' },
  { label: 'Journals & Scopus Papers', spread: 4, tag: 'Pages 5–6' },
  { label: 'Patents & Seed Grants', spread: 5, tag: 'Pages 7–8' },
  { label: 'Faculty Honors & NPTEL', spread: 6, tag: 'Pages 9–10' },
  { label: 'Student Hackathons', spread: 7, tag: 'Pages 11–12' },
  { label: 'FDPs & Alumni Connect', spread: 8, tag: 'Pages 13–14' },
  { label: 'Sports, Clubs & Placements', spread: 9, tag: 'Pages 15–16' },
]

const CAMPUS_CLUSTERS = [
  {
    cluster: 'Cluster 1',
    name: 'Computing & Intelligence',
    cardBg: 'bg-[#F6F8FF] border-[#DCE3FA]',
    borderAccent: 'border-t-[#4F46E5]',
    badgeClass: 'bg-[#EEF2FF] text-[#4338CA]',
    departments: ['CSE', 'AIML', 'ISE'],
  },
  {
    cluster: 'Cluster 2',
    name: 'Electronics & Embedded',
    cardBg: 'bg-[#F1FCFA] border-[#CBEFE9]',
    borderAccent: 'border-t-[#0D9488]',
    badgeClass: 'bg-[#ECFDF5] text-[#0F766E]',
    departments: ['ECE', 'EEE', 'ETE'],
  },
  {
    cluster: 'Cluster 3',
    name: 'Core Engineering',
    cardBg: 'bg-[#FFFBF2] border-[#F5E3BD]',
    borderAccent: 'border-t-[#D97706]',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E]',
    departments: ['Mechanical', 'Civil'],
  },
  {
    cluster: 'Cluster 4',
    name: 'Applied Sciences',
    cardBg: 'bg-[#F3F7FE] border-[#D7E4F8]',
    borderAccent: 'border-t-[#1E3A8A]',
    badgeClass: 'bg-[#DBEAFE] text-[#1E3A8A]',
    departments: ['Physics', 'Chemistry', 'Mathematics'],
  },
  {
    cluster: 'Cluster 5',
    name: 'Postgraduate Studies',
    cardBg: 'bg-[#FFF5F5] border-[#FAD9DB]',
    borderAccent: 'border-t-[#C02026]',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C]',
    departments: ['MCA', 'MBA'],
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    role: 'Faculty',
    roleKey: 'FACULTY',
    title: 'Submit & Auto-Save',
    desc: 'Log publications, patents, certifications, and events with automatic draft recovery.',
    icon: FileText,
    pill: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]',
    ring: 'hover:border-[#4338CA]/50',
    numColor: 'text-[#4338CA]',
  },
  {
    step: '02',
    role: 'Coordinator',
    roleKey: 'COORDINATOR',
    title: 'Curate & Refine',
    desc: 'Review cluster submissions, send revision feedback, and generate Momentum reports.',
    icon: RotateCcw,
    pill: 'bg-[#FFFBF2] text-[#8F6317] border-[#F4DBA3]',
    ring: 'hover:border-[#C9962C]/60',
    numColor: 'text-[#B45309]',
  },
  {
    step: '03',
    role: 'Admin',
    roleKey: 'ADMIN',
    title: 'Consolidate Issue',
    desc: 'Merge cluster reports cleanly with official BMSIT&M front, editorial, and TOC pages.',
    icon: Layers,
    pill: 'bg-[#F1F5F9] text-[#1B3B82] border-[#CBD5E1]',
    ring: 'hover:border-[#1B3B82]/50',
    numColor: 'text-[#1B3B82]',
  },
  {
    step: '04',
    role: 'Campus Mail',
    roleKey: 'ADMIN',
    title: 'Verify & Publish PDF',
    desc: 'Preview active campus recipients and dispatch the formatted A4 PDF edition via email.',
    icon: Send,
    pill: 'bg-[#ECFDF5] text-[#0F766E] border-[#A7F3D0]',
    ring: 'hover:border-[#0F766E]/50',
    numColor: 'text-[#0F766E]',
  },
]

const ROLE_TABS = [
  {
    key: 'FACULTY',
    label: 'Faculty Members',
    badge: 'Submit & Track',
    icon: GraduationCap,
    tabActive: 'bg-[#4338CA] text-white border-[#4338CA] shadow-sm',
    badgeClass: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]',
    accentBar: 'from-[#4338CA] to-[#6366F1]',
    iconBox: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]',
    headline: 'Effortless Academic Logging with Zero Progress Loss',
    summary:
      'Log Scopus/IEEE publications, patents, NPTEL/SWAYAM certifications, and departmental events with guided forms and automatic draft saving.',
    highlights: [
      'Automatic local draft & photo preservation across wizard steps',
      'Bibliographic citation formatting for journals and conferences',
      'Instant revision alerts whenever a coordinator requests edits',
      'Direct visibility for all submitted & approved entries',
    ],
    previewMetric: { label: 'Submission Categories', value: '6 Structured Modules' },
    actionLabel: 'Open Faculty Portal',
  },
  {
    key: 'COORDINATOR',
    label: 'Cluster Coordinators',
    badge: 'Curate & Review',
    icon: Layers,
    tabActive: 'bg-[#B45309] text-white border-[#B45309] shadow-sm',
    badgeClass: 'bg-[#FFFBF2] text-[#8F6317] border-[#F4DBA3]',
    accentBar: 'from-[#C9962C] to-[#F59E0B]',
    iconBox: 'bg-[#FFFBF2] text-[#8F6317] border-[#F4DBA3]',
    headline: 'Curate Verified Entries into Standardized Cluster Reports',
    summary:
      'Review faculty submissions within your assigned clusters, approve or return entries with remarks, and assemble print-ready Momentum reports.',
    highlights: [
      'Inline editorial polishing before forwarding to central admin',
      'Two-way revision workflow replacing fragmented email threads',
      'Standardized 15-section grouping with clean photo framing',
      'Instant cluster report preview & queue handoff',
    ],
    previewMetric: { label: 'Report Standard', value: '15 Momentum Sections' },
    actionLabel: 'Open Coordinator Desk',
  },
  {
    key: 'ADMIN',
    label: 'Central Administration',
    badge: 'Consolidate & Publish',
    icon: ShieldCheck,
    tabActive: 'bg-[#0F766E] text-white border-[#0F766E] shadow-sm',
    badgeClass: 'bg-[#ECFDF5] text-[#0F766E] border-[#A7F3D0]',
    accentBar: 'from-[#0F766E] to-[#10B981]',
    iconBox: 'bg-[#ECFDF5] text-[#0F766E] border-[#A7F3D0]',
    headline: 'One-Click Consolidation, Recipient Review & PDF Dispatch',
    summary:
      'Configure masthead covers in Institute Settings, merge multi-cluster reports, inspect recipient emails, and publish or schedule issues.',
    highlights: [
      'Bulk faculty directory import & institutional role management',
      'Master consolidation merging all cluster reports cleanly',
      'Fullscreen recipient review before confirming mail dispatch',
      'Schedule wheel + multi-page A4 newsletter PDF delivery',
    ],
    previewMetric: { label: 'Output Engine', value: 'A4 Magazine PDF + Email' },
    actionLabel: 'Open Admin Console',
  },
]

function AnimatedMetricValue({ target, suffix = '', staticValue, active }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (target == null || !active) return undefined
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setCount(target)
      return undefined
    }

    let frameId
    const duration = 900
    const start = performance.now()
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(target * eased))
      if (progress < 1) frameId = requestAnimationFrame(step)
    }
    frameId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameId)
  }, [target, active])

  if (staticValue) return <span>{staticValue}</span>
  return (
    <span className="tabular-nums">
      {count}
      {suffix}
    </span>
  )
}

export default function HomePage() {
  const auth = useSelector((state) => state.auth)
  const isAuthenticated = Boolean(auth?.isAuthenticated)
  const currentUser = auth?.user
  const canViewNewsletters = isAuthenticated && currentUser?.role === 'SUPER_ADMIN'

  const [activeRoleKey, setActiveRoleKey] = useState('FACULTY')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [bookJump, setBookJump] = useState(null)

  const [statsRef, statsVisible] = useScrollReveal()
  const [workflowRef, workflowVisible] = useScrollReveal()
  const [showcaseRef, showcaseVisible] = useScrollReveal()
  const [playgroundRef, playgroundVisible] = useScrollReveal()
  const [spotlightRef, spotlightVisible] = useScrollReveal()
  const [heritageRef, heritageVisible] = useScrollReveal()
  const [rolesRef, rolesVisible] = useScrollReveal()
  const [faqRef, faqVisible] = useScrollReveal()

  const activeRole = ROLE_TABS.find((r) => r.key === activeRoleKey) || ROLE_TABS[0]
  const ActiveRoleIcon = activeRole.icon

  const handleSelectRoleFromPipeline = (roleKey) => {
    setActiveRoleKey(roleKey)
    document.getElementById('roles')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleJumpToBookSection = (spread) => {
    setBookJump({ spread, nonce: Date.now() })
    document.getElementById('flipbook')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div id="top" className="min-h-screen bg-[#FAF8F3] text-[#0F172A] font-sans selection:bg-[#C9962C]/25 selection:text-[#0F1B33]">
      {/* TOP STICKY EDITORIAL HEADER WITH OFFICIAL BMSIT&M LOCKUP */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E6E1D6] shadow-[0_2px_14px_rgba(15,27,51,0.06)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[62px] py-1 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0 group">
            <img
              src={BMS_LOGO_DATA_URL}
              alt="BMS Crest"
              className="h-10 w-10 sm:h-11 sm:w-11 object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="h-9 sm:h-10 w-[1.5px] bg-[#C02026]/80 shrink-0" aria-hidden="true" />
            <div className="min-w-0 leading-tight">
              <p className="hidden sm:block text-[9px] font-medium text-[#374151] leading-none truncate">
                ಬಿ.ಎಂ.ಎಸ್. ತಾಂತ್ರಿಕ ಮತ್ತು ವ್ಯವಸ್ಥಾಪನಾ ಮಹಾವಿದ್ಯಾಲಯ
              </p>
              <p className="text-[11px] sm:text-[14px] font-extrabold tracking-tight leading-tight truncate mt-0.5">
                <span className="text-[#C02026]">BMS</span>{' '}
                <span className="text-[#1B3B82]">INSTITUTE OF TECHNOLOGY &amp; MANAGEMENT</span>
              </p>
              <p className="hidden md:block text-[8.5px] font-medium text-[#374151] leading-none mt-0.5">
                (Autonomous Institution Under VTU) &bull; Yelahanka, Bengaluru - 560119
              </p>
            </div>
            <span className="hidden sm:block h-9 sm:h-10 w-[1.5px] bg-[#C02026]/80 shrink-0" aria-hidden="true" />
            <img
              src={jubileeBadge}
              alt="BMSITM 25 Years of Excellence (2002–2027)"
              className="hidden sm:block h-10 w-10 sm:h-11 sm:w-11 object-contain shrink-0 transition-transform duration-300 group-hover:rotate-3"
            />
          </Link>

          {/* Concise Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-semibold text-[#475467]">
            {[
              { href: '#flipbook', label: 'Edition Preview' },
              { href: '#workflow', label: 'Pipeline' },
              { href: '#departments', label: 'Departments' },
              { href: '#playground', label: 'Live Formatter' },
              { href: '#roles', label: 'Roles' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 hover:text-[#1B3B82] transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#C9962C] after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-200"
              >
                {item.label}
              </a>
            ))}
            {canViewNewsletters && (
              <Link
                to="/newsletters"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFBF2] border border-[#F4DBA3] text-[#8F6317] hover:border-[#C9962C] text-xs font-semibold transition-colors"
              >
                <BookOpen size={13} />
                <span>Issues</span>
              </Link>
            )}
          </nav>

          {/* Auth CTA + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-2.5">
                <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475467]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-[#0F1B33]">
                    {currentUser?.firstName || currentUser?.email}
                  </span>
                </span>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F1B33] hover:bg-[#1B3B82] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all group"
                >
                  <span>Dashboard</span>
                  <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#C9962C] to-[#E2B75B] hover:brightness-105 text-[#0F1B33] text-xs sm:text-sm font-bold shadow-sm transition-all group"
              >
                <span>Sign In</span>
                <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}

            <button
              type="button"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F1B33] hover:bg-[#F8FAFC] cursor-pointer"
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileNavOpen && (
          <nav className="lg:hidden border-t border-[#E6E1D6] bg-white px-4 py-3 space-y-1">
            {[
              { href: '#flipbook', label: 'Edition Preview' },
              { href: '#workflow', label: 'Editorial Pipeline' },
              { href: '#departments', label: 'Sections & Clusters' },
              { href: '#roles', label: 'Role Workspaces' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-[#344054] hover:bg-[#FAF8F3] hover:text-[#1B3B82]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-1 flex gap-2">
              {canViewNewsletters ? (
                <Link
                  to="/newsletters"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg border border-[#F4DBA3] bg-[#FFFBF2] text-xs font-semibold text-[#8F6317]"
                >
                  Published Issues
                </Link>
              ) : (
                <a
                  href="#workflow"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg border border-[#F4DBA3] bg-[#FFFBF2] text-xs font-semibold text-[#8F6317]"
                >
                  Editorial Flow
                </a>
              )}
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                onClick={() => setMobileNavOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-lg bg-[#0F1B33] text-xs font-semibold text-white"
              >
                {isAuthenticated ? 'Dashboard' : 'Sign In'}
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* ========================================================================
          HERO SHOWCASE — ARCHITECTURAL CAMPUS BACKDROP + DEAD-CENTER 3D BOOK
         ======================================================================== */}
      <section id="flipbook" className="relative overflow-hidden bg-[#0A1328] border-b border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-[1.02] pointer-events-none"
          style={{ backgroundImage: `url(${campusBg})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(8, 16, 34, 0.84) 0%, rgba(12, 23, 49, 0.68) 46%, rgba(8, 16, 34, 0.90) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 50% 56%, rgba(212, 160, 55, 0.16) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2.5 pb-5 sm:pt-3 sm:pb-6">
          <div className="max-w-3xl mx-auto text-center space-y-1">
            <div
              className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full backdrop-blur-md border border-white/20 text-[10.5px] font-semibold tracking-wider text-slate-100 uppercase"
              style={{ backgroundColor: 'rgba(11, 20, 42, 0.72)' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#E2B75B]" />
              <span>BMSIT&amp;M Pulse</span>
              <span className="text-white/40">&bull;</span>
              <span className="text-[#FDE68A]">Monthly Chronicle</span>
            </div>

            <h1 className="font-serif font-semibold text-2xl sm:text-3xl lg:text-[38px] text-white leading-tight tracking-tight drop-shadow-md">
              Official Institutional <span className="text-[#FDE68A]">Newsletters</span>
            </h1>

            <p className="text-xs sm:text-[13px] text-slate-200 max-w-xl mx-auto leading-snug">
              Click any page, use side arrows or &larr; / &rarr; keys to flip calmly through this 20-page edition.
            </p>
          </div>

          <div className="mt-2 sm:mt-3 flex justify-center">
            <div className="w-full max-w-[1060px]">
              <NewsletterFlipBook externalJump={bookJump} />
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================
          ANIMATED INSTITUTIONAL IMPACT STRIP
         ======================================================================== */}
      <section className="py-7 bg-white border-b border-[#E2E8F0]">
        <div
          ref={statsRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${statsVisible ? 'is-visible' : ''}`}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {IMPACT_METRICS.map((metric) => {
              const Icon = metric.icon
              return (
                <div
                  key={metric.label}
                  className={`flex items-center gap-3.5 p-3.5 rounded-xl border shadow-2xs ${metric.cardClass}`}
                >
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${metric.iconBg}`}>
                    <Icon size={20} className={metric.accent} />
                  </div>
                  <div className="min-w-0">
                    <p className={`font-serif font-bold text-2xl sm:text-[26px] leading-none ${metric.accent}`}>
                      <AnimatedMetricValue
                        target={metric.target}
                        suffix={metric.suffix}
                        staticValue={metric.staticValue}
                        active={statsVisible}
                      />
                    </p>
                    <p className="text-xs font-bold text-[#0B152B] mt-1">{metric.label}</p>
                    <p className="text-[11px] text-[#475569] leading-snug">{metric.sub}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================
          4-STEP EDITORIAL PIPELINE (#workflow)
         ======================================================================== */}
      <section id="workflow" className="scroll-mt-16 py-12 sm:py-14 bg-[#F2F6FC] border-b border-[#DCE5F2]">
        <div
          ref={workflowRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${workflowVisible ? 'is-visible' : ''}`}
        >
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE] text-[11px] font-bold uppercase tracking-wider mb-3">
              Connected Editorial Flow
            </span>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#0F1B33] tracking-tight">
              The 4-Step Newsletter Pipeline
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#475467]">
              Select any stage below to inspect that role&rsquo;s workspace capabilities.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-[2px] bg-gradient-to-r from-[#4338CA]/30 via-[#C9962C]/50 to-[#0F766E]/40 pointer-events-none" />

            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon
              return (
                <button
                  key={step.step}
                  type="button"
                  onClick={() => handleSelectRoleFromPipeline(step.roleKey)}
                  className={`relative text-left bg-white rounded-2xl p-6 border border-[#E4E7EC] shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer group ${step.ring}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#FAF8F3] border border-[#E6E1D6] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Icon size={20} className={step.numColor} />
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${step.pill}`}>
                      {step.role}
                    </span>
                  </div>
                  <p className={`font-serif font-semibold text-2xl ${step.numColor} mb-1 tabular-nums`}>
                    {step.step}
                  </p>
                  <h3 className="font-serif font-semibold text-lg text-[#0F1B33] mb-1.5 flex items-center justify-between">
                    <span>{step.title}</span>
                    <ChevronRight size={15} className="text-slate-400 group-hover:text-[#1B3B82] group-hover:translate-x-0.5 transition-all" />
                  </h3>
                  <p className="text-xs text-[#475467] leading-relaxed">{step.desc}</p>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================
          INSIDE EVERY EDITION MOSAIC + PARTICIPATING DEPARTMENTS (#departments)
         ======================================================================== */}
      <section id="departments" className="scroll-mt-16 py-12 sm:py-14 bg-white border-b border-[#E2E8F0]">
        <div
          ref={showcaseRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 reveal-block ${showcaseVisible ? 'is-visible' : ''}`}
        >
          {/* Dramatic Royal Sapphire Edition Mosaic */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0B152B] via-[#132651] to-[#1E3A8A] border border-[#243B6B] p-6 sm:p-8 shadow-xl text-white relative overflow-hidden">
            <div
              className="absolute -right-12 -top-12 w-64 h-64 rounded-full blur-3xl pointer-events-none"
              style={{ backgroundColor: 'rgba(212, 160, 55, 0.16)' }}
            />
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/20 text-[11px] font-bold uppercase tracking-wider mb-2.5 text-[#FDE68A]"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
                >
                  <Sparkles size={12} /> Click-to-Preview in 3D Book
                </span>
                <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-white tracking-tight">
                  Inside Every Monthly Chronicle
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 max-w-md">
                Click any section tile below to smoothly scroll up and open the 3D book to that exact spread.
              </p>
            </div>

            <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {EDITION_SECTIONS.map((sec) => (
                <button
                  key={sec.label}
                  type="button"
                  onClick={() => handleJumpToBookSection(sec.spread)}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-white/15 hover:border-[#FDE68A] text-left transition-all cursor-pointer group"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.09)' }}
                >
                  <span className="text-xs font-semibold text-white group-hover:text-[#FDE68A] transition-colors truncate">
                    {sec.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FDE68A]/90 shrink-0">
                    <span>{sec.tag}</span>
                    <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Participating Clusters & Departments Ribbon */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-7">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#0F766E] border border-[#A7F3D0] text-[11px] font-bold uppercase tracking-wider mb-2.5">
                Campus-Wide Coverage
              </span>
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-[#0B152B] tracking-tight">
                Participating Clusters &amp; Departments
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {CAMPUS_CLUSTERS.map((grp) => (
                <div
                  key={grp.cluster}
                  className={`rounded-xl border border-t-4 ${grp.cardBg} ${grp.borderAccent} p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3`}
                >
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${grp.badgeClass}`}>
                      {grp.cluster}
                    </span>
                    <h3 className="font-serif font-semibold text-sm text-[#0B152B] mt-2 leading-snug">
                      {grp.name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.departments.map((dept) => (
                      <span
                        key={dept}
                        className="px-2 py-0.5 rounded-md bg-white border border-slate-200/90 text-[11px] font-semibold text-[#334155]"
                      >
                        {dept}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================
          LIVE NEWSLETTER FORMATTER PLAYGROUND (#playground)
         ======================================================================== */}
      <section id="playground" className="scroll-mt-16 py-12 sm:py-14 bg-[#F2F6FC] border-b border-[#DCE5F2]">
        <div
          ref={playgroundRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${playgroundVisible ? 'is-visible' : ''}`}
        >
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#1E3A8A] border border-[#CBD5E1] text-[11px] font-bold uppercase tracking-wider mb-2.5">
              Interactive Preview Demo
            </span>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#0B152B] tracking-tight">
              Watch Entries Format Themselves
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#475569]">
              Pick an academic category or customize fields below to preview authentic BMSIT&amp;M print output instantly.
            </p>
          </div>

          <LiveNewsletterPlayground />
        </div>
      </section>

      {/* ========================================================================
          EDITORIAL SPOTLIGHT: PRINCIPAL'S NOTE & FEATURED STORIES (#spotlight)
         ======================================================================== */}
      <section id="spotlight" className="scroll-mt-16 py-12 sm:py-14 bg-white border-b border-[#E2E8F0]">
        <div
          ref={spotlightRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${spotlightVisible ? 'is-visible' : ''}`}
        >
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFBF2] text-[#8F6317] border border-[#F4DBA3] text-[11px] font-bold uppercase tracking-wider mb-2.5">
              Editorial Spotlight
            </span>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#0B152B] tracking-tight">
              Leadership Note &amp; Top Issue Highlights
            </h2>
          </div>

          <EditorialSpotlight onJumpToSpread={handleJumpToBookSection} />
        </div>
      </section>

      {/* ========================================================================
          BMSIT&M SILVER JUBILEE HERITAGE TIMELINE (#heritage)
         ======================================================================== */}
      <section
        id="heritage"
        className="scroll-mt-16 py-12 sm:py-14 bg-gradient-to-br from-[#0B1426] via-[#0F1B33] to-[#16274C] text-white border-b border-white/10"
      >
        <div
          ref={heritageRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${heritageVisible ? 'is-visible' : ''}`}
        >
          <SilverJubileeTimeline />
        </div>
      </section>

      {/* ========================================================================
          INTERACTIVE ROLE WORKSPACES (#roles)
         ======================================================================== */}
      <section id="roles" className="scroll-mt-16 py-12 sm:py-14 bg-[#F2F6FC] border-b border-[#DCE5F2]">
        <div
          ref={rolesRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${rolesVisible ? 'is-visible' : ''}`}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#8F6317] border border-[#F4DBA3] text-[11px] font-bold uppercase tracking-wider mb-2.5">
                Role-Based Workspaces
              </span>
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#0B152B] tracking-tight">
                Dedicated Desk for Every Academic Role
              </h2>
            </div>

            {/* Single-Row Desktop Segmented Switcher */}
            <div className="flex flex-wrap lg:flex-nowrap shrink-0 gap-2 bg-white p-1.5 rounded-xl border border-[#DCE5F2] shadow-2xs">
              {ROLE_TABS.map((tab) => {
                const TabIcon = tab.icon
                const isSelected = tab.key === activeRoleKey
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveRoleKey(tab.key)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? tab.tabActive
                        : 'bg-[#F8FAFD] border-transparent text-[#475569] hover:text-[#0B152B] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <TabIcon size={14} />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#DCE5F2] shadow-sm overflow-hidden">
            <div className={`h-1.5 w-full bg-gradient-to-r ${activeRole.accentBar}`} />
            <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`w-11 h-11 rounded-xl border flex items-center justify-center ${activeRole.iconBox}`}>
                    <ActiveRoleIcon size={22} />
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${activeRole.badgeClass}`}>
                    {activeRole.badge}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif font-semibold text-2xl sm:text-3xl text-[#0F1B33]">
                    {activeRole.headline}
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#475467] leading-relaxed">
                    {activeRole.summary}
                  </p>
                </div>

                <div className="pt-1 flex flex-wrap gap-3">
                  <Link
                    to={isAuthenticated ? '/dashboard' : '/login'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F1B33] hover:bg-[#1B3B82] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
                  >
                    <span>{isAuthenticated ? 'Go to Workspace' : activeRole.actionLabel}</span>
                    <ChevronRight size={15} />
                  </Link>
                  {canViewNewsletters && (
                    <Link
                      to="/newsletters"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#FFFBF2] text-[#0F1B33] border border-[#CBD5E1] hover:border-[#C9962C] text-xs sm:text-sm font-semibold transition-colors"
                    >
                      <BookOpen size={15} className="text-[#8F6317]" />
                      <span>Browse Editions</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#F6F9FE] rounded-xl border border-[#DCE6F5] p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#DCE6F5]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    {activeRole.previewMetric.label}
                  </span>
                  <span className="text-xs font-bold text-[#1E3A8A]">
                    {activeRole.previewMetric.value}
                  </span>
                </div>
                <div className="space-y-3">
                  {activeRole.highlights.map((item) => (
                    <div key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#334155]">
                      <CheckCircle2 size={16} className="text-[#0D9488] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================
          QUICK HELP & FAQ ACCORDION (#faq)
         ======================================================================== */}
      <section id="faq" className="scroll-mt-16 py-12 sm:py-14 bg-white">
        <div
          ref={faqRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-block ${faqVisible ? 'is-visible' : ''}`}
        >
          <HomepageFaqAccordion isAuthenticated={isAuthenticated} />
        </div>
      </section>

      {/* ========================================================================
          INSTITUTIONAL FOOTER
         ======================================================================== */}
      <footer className="bg-[#0B1222] text-slate-400 text-xs border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-7 mb-7 border-b border-white/10">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={BMS_LOGO_DATA_URL}
                  alt="BMS Crest"
                  className="h-11 w-11 rounded-full bg-white p-0.5 object-contain shrink-0"
                />
                <img
                  src={jubileeBadge}
                  alt="25 Years of Excellence"
                  className="h-11 w-11 object-contain shrink-0"
                />
                <div>
                  <h4 className="font-serif font-semibold text-white text-sm">
                    BMS Institute of Technology and Management
                  </h4>
                  <p className="text-[11px] text-[#E2B75B] uppercase tracking-wider font-semibold">
                    Autonomous Institution Under VTU &bull; NBA &amp; NAAC Accredited
                  </p>
                </div>
              </div>
              <p className="text-slate-400 leading-relaxed max-w-md">
                Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru - 560119. College Newsletter Management System (CNMS).
              </p>
            </div>

            <div>
              <p className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
                Portal Directory
              </p>
              <ul className="space-y-2">
                <li>
                  <a href="#flipbook" className="hover:text-[#E2B75B] transition-colors">
                    Interactive Edition Preview
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-[#E2B75B] transition-colors">
                    4-Step Editorial Pipeline
                  </a>
                </li>
                <li>
                  <a href="#departments" className="hover:text-[#E2B75B] transition-colors">
                    Sections &amp; Departments
                  </a>
                </li>
                <li>
                  <a href="#roles" className="hover:text-[#E2B75B] transition-colors">
                    Role-Based Workspaces
                  </a>
                </li>
                <li>
                  <Link
                    to={isAuthenticated ? '/dashboard' : '/login'}
                    className="hover:text-[#E2B75B] transition-colors"
                  >
                    {isAuthenticated ? 'Workspace Dashboard' : 'Institutional Sign In'}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
                System Status
              </p>
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[11px] text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>All Portals Operational</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Admin &bull; Coordinator &bull; Faculty governance with automated A4 PDF delivery.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <p>&copy; {new Date().getFullYear()} BMS Institute of Technology &amp; Management. All rights reserved.</p>
            <a href="#top" className="hover:text-[#E2B75B] transition-colors">
              Back to Top
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
