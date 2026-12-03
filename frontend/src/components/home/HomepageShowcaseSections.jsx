import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, BookOpen, ChevronDown, ChevronRight, Coins, HelpCircle, History, Quote, Sparkles } from 'lucide-react'
import { PRINCIPAL_DATA_URL } from '../../assets/mastheadAssets'
import jubileeBadge from '../../assets/bmsit-25-years.png'

const SPOTLIGHT_STORIES = [
  {
    tag: 'Research Excellence',
    tagClass: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]',
    icon: BookOpen,
    iconColor: 'text-[#4338CA]',
    title: 'AURA-Net Deep Learning Watermarking in IEEE Access',
    summary:
      'Dr. Muneshwara M S published a Scopus Q1 framework engineered for print-and-capture resilient visual security.',
    spread: 4,
    pageHint: 'Jump to Pages 5–6',
  },
  {
    tag: 'National Honors',
    tagClass: 'bg-[#FFFBF2] text-[#8F6317] border-[#F4DBA3]',
    icon: Award,
    iconColor: 'text-[#B45309]',
    title: "Team Byte Places 5th Nationally at IIT Jodhpur Prometeo'26",
    summary:
      'ECE undergraduate innovators outperformed national hardware finalists in the Wirewizard embedded circuit challenge.',
    spread: 7,
    pageHint: 'Jump to Pages 11–12',
  },
  {
    tag: 'Funded Innovation',
    tagClass: 'bg-[#ECFDF5] text-[#0F766E] border-[#A7F3D0]',
    icon: Coins,
    iconColor: 'text-[#0F766E]',
    title: '₹12+ Lakhs Institutional Seed Research Grants Awarded',
    summary:
      'Cross-departmental faculty research teams across ECE, ETE, CSE, MCA & Civil received seed funding and IPR support.',
    spread: 5,
    pageHint: 'Jump to Pages 7–8',
  },
]

const JUBILEE_MILESTONES = [
  {
    era: '2002',
    badge: 'Foundation',
    title: 'BMS Institute of Technology & Management Established',
    desc: 'Founded in Yelahanka, Bengaluru under the prestigious BMS Educational Trust to cultivate ethical engineering talent.',
    highlight: 'Rooted in a 75+ year BMS academic legacy of technical leadership in Karnataka.',
  },
  {
    era: '2016–2019',
    badge: 'Accreditation',
    title: 'NAAC Grade-A & Multiple NBA Program Accreditations',
    desc: 'Recognized nationally for outcome-based engineering education, dedicated research labs, and interdisciplinary mentorship.',
    highlight: 'Established VTU-recognized Research Centers across core & computing departments.',
  },
  {
    era: '2021–2024',
    badge: 'VTU Autonomy',
    title: 'Autonomous Curriculum & BICEP Startup Ecosystem',
    desc: 'Conferred Autonomous Institution status under VTU with modern Scheme curricula, industry Boards of Studies, and incubation.',
    highlight: 'Expanded cross-campus hackathons, IPR filings, and industry CoE collaborations.',
  },
  {
    era: '2026–2027',
    badge: '25 Years Silver Jubilee',
    title: 'Unified Digital Chronicle via BMSIT&M Pulse (CNMS)',
    desc: 'Celebrating 25 Years of Excellence with transparent, paperless faculty reporting, cluster review, and automated PDF publishing.',
    highlight: 'Connecting all 5 academic clusters into one institutional archival memory.',
  },
]

const FAQ_ITEMS = [
  {
    q: 'How does continuous draft & photo autosave protect my work?',
    a: 'Every wizard step automatically saves entered fields locally in your browser and persists uploaded photos in IndexedDB until final submission—even if your session times out or page refreshes.',
  },
  {
    q: 'What happens when a Coordinator requests revisions on an entry?',
    a: 'You see a clear revision banner with the coordinator’s remarks inside your workspace. After updating the text or image, re-submit directly without re-entering unrelated fields.',
  },
  {
    q: 'How are all 5 clusters merged into one final newsletter issue?',
    a: 'Cluster Coordinators review and assemble standardized 15-section Momentum cluster reports. Central Administration consolidates selected cluster reports cleanly into a single A4 edition framed with masthead and TOC pages.',
  },
  {
    q: 'How does the Admin verify recipients before mailing the newsletter PDF?',
    a: 'Clicking Publish opens a full-screen recipient verification modal displaying exact recipient counts, email addresses, and departments before the formatted multi-page PDF is dispatched or scheduled.',
  },
  {
    q: 'How do newly onboarded faculty receive login access?',
    a: 'Administrators onboard faculty via directory import with temporary institutional credentials. On first login, users verify or change their password directly through the guided portal.',
  },
]

export function EditorialSpotlight({ onJumpToSpread }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Elevated Ivory & Champagne Gold Leadership Note */}
      <div
        className="lg:col-span-5 rounded-2xl border border-[#E5C98B] p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-sm relative overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #FFFDF7 0%, #FFF7E4 65%, #FCEFC9 100%)',
        }}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#8F6317] border border-[#E5C98B] text-[11px] font-bold uppercase tracking-wider shadow-2xs">
              From the Principal&rsquo;s Desk
            </span>
            <Quote size={24} className="text-[#C9962C]/55" />
          </div>

          <blockquote className="font-serif text-base sm:text-lg text-[#0B152B] leading-relaxed italic">
            &ldquo;Our monthly institutional chronicle reflects the collective curiosity of our faculty and students&mdash;bridging classroom rigour, high-impact publications, and socially meaningful engineering.&rdquo;
          </blockquote>

          <div className="flex flex-wrap gap-2 pt-1">
            {['Monthly Edition', '5 Academic Clusters', 'A4 Print Standard'].map((pill) => (
              <span
                key={pill}
                className="px-2.5 py-1 rounded-lg bg-white/90 border border-[#E5C98B]/80 text-[10.5px] font-semibold text-[#6E490A]"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3.5 pt-4 border-t border-[#E5C98B]/70">
          <img
            src={PRINCIPAL_DATA_URL}
            alt="Dr. Sanjay H A"
            className="w-12 h-14 object-cover rounded-lg border-2 border-white shadow-sm shrink-0"
          />
          <div>
            <p className="font-serif font-bold text-sm text-[#0B152B]">Dr. Sanjay H A</p>
            <p className="text-xs font-semibold text-[#C02026]">Principal, BMSIT&amp;M</p>
            <p className="text-[11px] text-[#64748B]">Chief Patron, Campus Pulse Editorial Board</p>
          </div>
        </div>
      </div>

      {/* Right: 3 Clickable Sapphire-Framed Story Cards */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
        {SPOTLIGHT_STORIES.map((story) => {
          const Icon = story.icon
          return (
            <button
              key={story.title}
              type="button"
              onClick={() => onJumpToSpread?.(story.spread)}
              className="w-full text-left rounded-2xl bg-[#F6F9FE] hover:bg-white border border-[#DCE6F5] hover:border-[#2563EB] p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-white border border-[#DCE6F5] flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform shadow-2xs">
                <Icon size={18} className={story.iconColor} />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${story.tagClass}`}>
                    {story.tag}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A8A] group-hover:translate-x-0.5 transition-transform">
                    <span>{story.pageHint}</span>
                    <ChevronRight size={13} />
                  </span>
                </div>
                <h3 className="font-serif font-semibold text-base text-[#0B152B] leading-snug">
                  {story.title}
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">{story.summary}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function SilverJubileeTimeline() {
  const [activeIndex, setActiveIndex] = useState(3)
  const current = JUBILEE_MILESTONES[activeIndex]

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/20 text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
          >
            <History size={12} />
            <span>25 Years of Excellence &bull; 2002–2027</span>
          </div>
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-white tracking-tight">
            BMSIT&amp;M Silver Jubilee Journey
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <img
            src={jubileeBadge}
            alt="BMSITM 25 Years Emblem"
            className="h-14 w-14 object-contain bg-white rounded-full p-1 shadow-lg border-2 border-[#D4A037]"
          />
          <div className="text-xs text-slate-300 leading-tight">
            <p className="font-bold text-white">Silver Jubilee Chronicle</p>
            <p className="text-[#FDE68A]">Click any milestone year below</p>
          </div>
        </div>
      </div>

      {/* Interactive Year Track */}
      <div className="relative pt-2">
        <div
          className="hidden md:block absolute top-[26px] left-[8%] right-[8%] h-[2px] pointer-events-none"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
        />
        <div
          className="hidden md:block absolute top-[26px] left-[8%] h-[2px] bg-gradient-to-r from-[#C9962C] to-[#FDE68A] transition-all duration-500 pointer-events-none"
          style={{ width: `${(activeIndex / (JUBILEE_MILESTONES.length - 1)) * 84}%` }}
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 relative">
          {JUBILEE_MILESTONES.map((item, idx) => {
            const isActive = idx === activeIndex
            return (
              <button
                key={item.era}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#FDE68A] shadow-lg -translate-y-0.5'
                    : 'border-white/15 hover:border-white/35'
                }`}
                style={{
                  backgroundColor: isActive ? 'rgba(212, 160, 55, 0.16)' : 'rgba(255, 255, 255, 0.05)',
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-colors ${
                      isActive
                        ? 'bg-[#FDE68A] border-white shadow-[0_0_12px_rgba(253,230,138,0.8)]'
                        : 'bg-[#0F1B33] border-white/40'
                    }`}
                  />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    {item.badge}
                  </span>
                </div>
                <p className={`font-serif font-bold text-lg ${isActive ? 'text-[#FDE68A]' : 'text-white'}`}>
                  {item.era}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Milestone Detail Card */}
      <div
        className="rounded-2xl border border-white/20 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xl"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.07)' }}
      >
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FDE68A]">
            <Sparkles size={14} />
            <span>{current.era} &bull; {current.badge}</span>
          </div>
          <h3 className="font-serif font-semibold text-xl sm:text-2xl text-white">
            {current.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{current.desc}</p>
        </div>

        <div
          className="md:w-72 shrink-0 rounded-xl border border-[#FDE68A]/30 p-4 text-xs text-slate-100 leading-relaxed"
          style={{ backgroundColor: 'rgba(11, 20, 42, 0.65)' }}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A] mb-1">Key Milestone</p>
          <p>{current.highlight}</p>
        </div>
      </div>
    </div>
  )
}

export function HomepageFaqAccordion({ isAuthenticated = false }) {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Intro + Institutional Access Support Card */}
      <div className="lg:col-span-5 space-y-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1E3A8A] border border-[#C7D2FE] text-[11px] font-bold uppercase tracking-wider mb-3">
            <HelpCircle size={12} /> Quick Answers
          </span>
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#0B152B] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-[#475569] leading-relaxed">
            Everything faculty, coordinators, and administrators need to know about drafting, reviewing, and publishing issues cleanly.
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#0B152B] via-[#132651] to-[#1E3A8A] p-6 text-white shadow-md border border-[#243B6B] space-y-4">
          <div className="space-y-1.5">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#FDE68A]">
              BMSIT&amp;M Institutional Access
            </p>
            <h3 className="font-serif font-semibold text-xl text-white">
              Ready to Log Your Department&rsquo;s Progress?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sign in with your college ID to access continuous draft autosave and cluster review tools.
            </p>
          </div>
          <Link
            to={isAuthenticated ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4A037] hover:bg-[#E2AF47] text-[#0B152B] text-xs font-bold shadow-sm transition-colors group"
          >
            <span>{isAuthenticated ? 'Enter CNMS Dashboard' : 'Sign In to CNMS Portal'}</span>
            <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>

      {/* Right Expandable Question Stack */}
      <div className="lg:col-span-7 space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = idx === openIndex
          return (
            <div
              key={item.q}
              className={`rounded-xl border transition-all ${
                isOpen
                  ? 'bg-white border-[#2563EB] shadow-sm'
                  : 'bg-[#F6F9FE] border-[#DCE6F5] hover:bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-serif font-semibold text-sm sm:text-base text-[#0B152B]">
                  {item.q}
                </span>
                <ChevronDown
                  size={17}
                  className={`text-[#1E3A8A] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 pt-0 text-xs sm:text-sm text-[#475569] leading-relaxed border-t border-[#EDF2F9]">
                  <p className="pt-3">{item.a}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
