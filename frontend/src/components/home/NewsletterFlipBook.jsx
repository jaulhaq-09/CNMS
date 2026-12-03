import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Award, BookOpen, Briefcase, ChevronLeft, ChevronRight, GraduationCap, Pause, Play, RotateCcw, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { BMS_LOGO_DATA_URL, BMS_CAMPUS_PHOTO_DATA_URL } from '../../assets/coverAssets'
import { FOUNDER_1_DATA_URL, FOUNDER_2_DATA_URL, PRINCIPAL_DATA_URL } from '../../assets/mastheadAssets'
import { BACKCOVER_PHOTO_DATA_URL } from '../../assets/backcoverAssets'
import jubileeBadge from '../../assets/bmsit-25-years.png'

const SPREAD_LABELS = [
  'Front Cover',
  'Editorial & Table of Contents',
  'Pages 1–2 • Events & Resource Persons',
  'Pages 3–4 • Workshops & Field Visits',
  'Pages 5–6 • Publications & Proceedings',
  'Pages 7–8 • Patents & Research Grants',
  'Pages 9–10 • Faculty Honors & NPTEL',
  'Pages 11–12 • Student Hackathons & Startups',
  'Pages 13–14 • FDPs & Alumni Connect',
  'Pages 15–16 • Sports, Clubs & Placements',
  'Back Cover',
]

function LargeTechArt() {
  return (
    <svg viewBox="0 0 430 430" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bigBookSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E40AF" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0F2557" />
        </linearGradient>
        <radialGradient id="bigBookGlow" cx="68%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.96" />
          <stop offset="32%" stopColor="#60A5FA" stopOpacity="0.54" />
          <stop offset="100%" stopColor="#0F2557" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="430" height="430" fill="url(#bigBookSky)" />
      <rect width="430" height="430" fill="url(#bigBookGlow)" />
      <g transform="translate(292 205)" fill="none" stroke="#93C5FD">
        <circle r="138" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="10 7" />
        <circle r="106" strokeOpacity="0.44" strokeWidth="5" strokeDasharray="34 14 10 8" />
        <circle r="76" strokeOpacity="0.68" strokeWidth="2.5" strokeDasharray="55 15" />
        <circle r="44" stroke="#E0F2FE" strokeWidth="3.5" />
        <circle r="19" fill="#FFFFFF" fillOpacity="0.95" stroke="none" />
      </g>
      <g transform="translate(245 68)" fill="none" stroke="#BAE6FD" strokeOpacity="0.45">
        <circle r="28" strokeWidth="4.5" strokeDasharray="10 6" />
        <circle r="17" strokeWidth="1.5" />
      </g>
      <polygon points="0,32 102,98 40,190 0,156" fill="#38BDF8" fillOpacity="0.24" stroke="#BAE6FD" strokeWidth="1.5" />
      <polygon points="108,120 192,184 130,278 52,212" fill="#0F172A" fillOpacity="0.34" stroke="#E0F2FE" strokeWidth="1.5" />
      <polygon points="0,206 88,274 28,366 0,340" fill="#38BDF8" fillOpacity="0.20" stroke="#93C5FD" strokeWidth="1.5" />
      <polygon points="94,300 172,364 112,430 38,430" fill="#F8FAFC" fillOpacity="0.92" stroke="#60A5FA" strokeWidth="1.5" />
    </svg>
  )
}

function CoverFrontPage() {
  return (
    <div className="relative w-full h-full bg-white flex flex-col overflow-hidden select-none">
      {/* Hardcover Left Spine Groove */}
      <div
        className="absolute inset-y-0 left-0 w-3.5 z-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(15,23,42,0.22) 0%, rgba(255,255,255,0.28) 45%, rgba(15,23,42,0.12) 78%, transparent 100%)',
        }}
      />

      {/* Top Crest Wedge + Campus Gate Masthead */}
      <div className="grid grid-cols-12 shrink-0 bg-white">
        <div
          className="col-span-4 bg-[#EBE5CE] flex items-center justify-center p-4"
          style={{ clipPath: 'polygon(0 0, 85% 0, 100% 44%, 56% 100%, 0 100%)' }}
        >
          <img src={BMS_LOGO_DATA_URL} alt="BMS Crest" className="w-24 h-24 object-contain drop-shadow-xs" />
        </div>
        <div className="col-span-8 flex flex-col">
          <div className="h-[104px] w-full overflow-hidden bg-[#EBE5CE]">
            <img src={BMS_CAMPUS_PHOTO_DATA_URL} alt="BMSIT Campus Gate" className="w-full h-full object-cover" />
          </div>
          <div className="px-4 py-3">
            <p className="text-xl font-extrabold text-[#C02026] leading-none font-sans tracking-tight">BMS</p>
            <p className="text-[12px] font-extrabold text-[#1B3B82] uppercase tracking-tight leading-tight mt-0.5 font-sans">
              Institute of Technology and Management
            </p>
            <p className="text-[9.5px] font-semibold text-slate-700 font-sans mt-1">
              An Autonomous Institute Under VTU &bull; NBA &amp; NAAC
            </p>
            <p className="text-[9px] text-slate-600 font-sans">Yelahanka, Bengaluru - 560119.</p>
          </div>
        </div>
      </div>

      {/* Royal Blue Volume & Issue Ribbon */}
      <div className="bg-[#1B3B82] text-white px-5 py-2.5 flex items-center justify-between text-xs font-bold font-sans shrink-0 shadow-xs">
        <span>Volume - 12 &nbsp;&bull;&nbsp; Issue - 01</span>
        <span className="text-[#FDE68A] tracking-wide uppercase text-[11px]">Monthly Newsletter</span>
      </div>

      {/* Lower Cover Tech Art + Jubilee Emblem */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <LargeTechArt />
        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
          <div
            className="px-3.5 py-2 rounded-lg backdrop-blur-md border border-white/25 text-white font-sans shadow-lg"
            style={{ backgroundColor: 'rgba(11, 20, 42, 0.78)' }}
          >
            <p className="text-[8.5px] uppercase tracking-widest text-[#FDE68A] font-bold">Campus Pulse Edition</p>
            <p className="text-xs font-semibold leading-tight mt-0.5">Official Academic &amp; Research Chronicle</p>
          </div>
          <img
            src={jubileeBadge}
            alt="25 Years of Excellence"
            className="w-12 h-12 object-contain bg-white rounded-full p-0.5 shadow-lg border border-[#D4A037]"
          />
        </div>
      </div>
    </div>
  )
}

function PageShell({ headerTag, pageNo, accent = '#C9962C', isLeft = false, children }) {
  return (
    <div
      className={`w-full h-full bg-[#FFFEFA] p-6 flex flex-col select-none ${
        isLeft ? 'border-r border-slate-200' : ''
      }`}
    >
      <div className="border border-slate-300 rounded-sm p-4 flex-1 flex flex-col justify-between bg-white">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <img src={BMS_LOGO_DATA_URL} alt="BMS Crest" className="w-7 h-7 object-contain" />
              <div className="font-sans leading-none">
                <span className="text-[11px] font-extrabold text-[#C02026] block">BMS</span>
                <span className="text-[7.8px] font-extrabold text-[#1B3B82] uppercase">
                  Institute of Technology &amp; Mgmt
                </span>
              </div>
            </div>
            <span
              className="text-[8.5px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs"
              style={{ color: accent, backgroundColor: '#FAF8F3', border: '1px solid #E6E1D6' }}
            >
              {headerTag}
            </span>
          </div>

          {children}
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between font-sans text-[9.5px] font-semibold text-slate-500">
          <span>BMSIT&amp;M Monthly Newsletter</span>
          <span className="text-slate-800">Page {pageNo}</span>
        </div>
      </div>
    </div>
  )
}

function EditorialLeftPage() {
  return (
    <div className="w-full h-full bg-[#FFFEFA] p-6 flex flex-col justify-between overflow-hidden select-none border-r border-slate-200">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5 pt-1">
          <img src={BMS_LOGO_DATA_URL} alt="BMS Crest" className="w-10 h-10 object-contain" />
          <div className="font-sans leading-none">
            <span className="text-sm font-extrabold text-[#C02026] block">BMS</span>
            <span className="text-[9px] font-extrabold text-[#1B3B82] uppercase tracking-tight">
              Institute of Technology &amp; Mgmt
            </span>
            <span className="text-[8px] text-slate-500 block mt-0.5">Yelahanka, Bengaluru - 560119</span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 shrink-0">
          <div className="text-center w-[72px]">
            <img src={FOUNDER_1_DATA_URL} alt="Late Sri B. M. Sreenivasaiah" className="w-11 h-12 object-cover border border-slate-300 mx-auto rounded-xs" />
            <p className="text-[7px] font-bold text-[#C02026] mt-0.5 leading-tight">Late Sri B. M. Sreenivasaiah</p>
            <p className="text-[6.5px] text-slate-600 leading-tight">Founder, BMSCE</p>
          </div>
          <div className="text-center w-[72px]">
            <img src={FOUNDER_2_DATA_URL} alt="Late Sri B. S. Narayan" className="w-11 h-12 object-cover border border-slate-300 mx-auto rounded-xs" />
            <p className="text-[7px] font-bold text-[#C02026] mt-0.5 leading-tight">Late Sri B. S. Narayan</p>
            <p className="text-[6.5px] text-slate-600 leading-tight">Donor Trustee</p>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-[#F3F4F6] rounded-lg p-4 mt-3 flex flex-col justify-between gap-3 border border-slate-200/80">
        <div className="bg-[#FCE7CF] border border-[#EBC69E] rounded-lg p-4 space-y-3">
          <div>
            <h4 className="font-serif font-bold text-xs text-[#0F1B33] mb-1">Vision</h4>
            <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937]">
              To emerge as one of the finest technical institutions of higher learning, developing competent, ethical and environment-friendly engineering professionals.
            </p>
          </div>
          <div className="pt-2.5 border-t border-[#EBC69E]/80">
            <h4 className="font-serif font-bold text-xs text-[#0F1B33] mb-1">Mission</h4>
            <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937]">
              Accomplish a stimulating learning environment through high quality academic instruction, innovation and industry-institute interface.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-3.5 border border-slate-200 shadow-2xs">
          <div className="font-sans text-[10px] text-[#374151] space-y-1">
            <p><strong className="text-[#0F1B33]">PHONE:</strong> 080 - 2952 1171 / 6873 0444</p>
            <p><strong className="text-[#0F1B33]">EMAIL:</strong> principal@bmsit.in</p>
            <p><strong className="text-[#0F1B33]">WEB:</strong> https://bmsit.ac.in/</p>
          </div>
          <div className="text-center shrink-0">
            <img src={PRINCIPAL_DATA_URL} alt="Dr. Sanjay H A" className="w-12 h-14 object-cover border border-slate-400 mx-auto rounded-xs" />
            <p className="text-[8.5px] font-bold text-[#C02026] mt-0.5">Dr. Sanjay H A</p>
            <p className="text-[7.5px] text-slate-600">Principal, BMSIT&amp;M</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function TocRightPage({ onJumpToSpread }) {
  const rows = [
    ['Events Conducted', '1', 2],
    ['Faculty as Resource Person', '2', 2],
    ['Workshops & Seminars Organised', '3', 3],
    ['Industrial Visits & Field Insights', '4', 3],
    ['International Journal Publications', '5', 4],
    ['Conference Proceedings & Book Chapters', '6', 4],
    ['Patents Published & Granted', '7', 5],
    ['Funded Research & Seed Grants', '8', 5],
    ['Faculty Achievements & Honours', '9', 6],
    ['NPTEL / SWAYAM Certifications', '10', 6],
    ['Student Achievements & Hackathons', '11', 7],
    ['Faculty Development Programmes (FDP)', '13', 8],
    ['Alumni Interaction & Mentorship', '14', 8],
    ['Sports, NCC & Club Activities', '15', 9],
    ['Placement & Advisory Highlights', '16', 9],
  ]

  return (
    <div className="w-full h-full bg-[#FFFEFA] p-6 flex flex-col justify-between overflow-hidden select-none">
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h4 className="font-serif font-bold text-base text-[#18224B]">Table of Contents</h4>
          <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] text-[9px] font-bold font-sans border border-[#C7D2FE]">
            Select Row to Open
          </span>
        </div>

        <div className="border border-slate-700 rounded-xs overflow-hidden text-[10px] font-serif bg-white">
          <div className="grid grid-cols-[1fr_52px] bg-[#FAF8F3] border-b border-slate-700 font-bold text-[#0F1B33]">
            <div className="px-3 py-1 border-r border-slate-400">Section Title</div>
            <div className="px-1 py-1 text-center">Page</div>
          </div>
          {rows.map(([title, pg, targetSpread]) => (
            <button
              key={title}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onJumpToSpread(targetSpread)
              }}
              className="w-full grid grid-cols-[1fr_52px] text-left border-b last:border-b-0 border-slate-200 hover:bg-[#FFFBF2] transition-colors cursor-pointer"
            >
              <div className="px-3 py-[3.8px] italic text-[#1F2937] border-r border-slate-300 truncate">
                {title}
              </div>
              <div className="px-1 py-[3.8px] text-center font-sans font-bold text-[#1B3B82] tabular-nums">
                {pg}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div
        className="p-2 rounded-md mt-2.5 border border-[#7EC28D]"
        style={{ backgroundColor: 'rgba(126, 194, 141, 0.35)' }}
      >
        <div className="bg-white/95 px-3 py-2 text-center font-sans rounded-xs">
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#0F1B33] mb-0.5">Editorial Board</p>
          <p className="text-[9px] font-bold text-[#1B3B82]">Dr. Ambika R, Dean (Students&apos; Welfare)</p>
          <p className="text-[9px] font-bold text-[#C02026]">Dr. Surekha R Gondkar, Assoc. Prof., ECE</p>
          <p className="text-[9px] font-bold text-[#1B3B82]">Dr. Shanthi D L, Assoc. Prof., CSE</p>
          <p className="text-[8px] font-semibold text-slate-600 mt-0.5">
            Ms. Vishishta Shenoy &bull; Ms. Varsha B &bull; Mr. Harsh Kumar
          </p>
        </div>
      </div>
    </div>
  )
}

function EventsLeftPage() {
  return (
    <PageShell headerTag="Campus Events" pageNo="1" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#C9962C] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Events Conducted
      </div>
      <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        &bull; The 77th Republic Day Celebration at BMSIT&amp;M witnessed ceremonial flag unfurling by the Principal, march-past salute by the NCC Army &amp; Naval contingents, and patriotic cultural showcases.
      </p>
      <div className="border border-slate-300 rounded-xs overflow-hidden bg-slate-50 shadow-2xs">
        <img src={BMS_CAMPUS_PHOTO_DATA_URL} alt="Campus Republic Day Showcase" className="w-full h-40 object-cover" />
      </div>
      <div className="bg-[#FCE7CF] border-l-4 border-[#C9962C] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Annual Innovation Expo
      </div>
      <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        &bull; Over 95 interdisciplinary student prototypes across Robotics, Clean Mobility, and Healthcare AI were demonstrated to visiting industry evaluators.
      </p>
    </PageShell>
  )
}

function ResourcePersonRightPage() {
  return (
    <PageShell headerTag="Keynote Talks" pageNo="2">
      <div className="bg-[#FCE7CF] border-l-4 border-[#C9962C] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Faculty as Resource Person
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Dr. Usha B A</strong>, Professor, Dept. of AIML, delivered a technical masterclass on <em>&ldquo;Patch Assessment &amp; Secure Firmware Auditing&rdquo;</em> under the MeitY ISEA &amp; CDAC initiative.
        </p>
        <p>
          &bull; <strong>Dr. Seema Singh</strong>, Dept. of ECE, chaired the IEEE Signal Processing Society regional symposium panel on Low-Power Bio-Signal Hardware.
        </p>
        <p>
          &bull; <strong>Dr. Niranjan K</strong>, Dept. of CSE, conducted an invited session on <em>Zero-Trust Microservices</em> for 120+ faculty attendees across VTU affiliated institutions.
        </p>
      </div>
      <div className="bg-[#FCE7CF] border-l-4 border-[#1B3B82] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        MoU &amp; Academic Collaborations
      </div>
      <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        &bull; Signed strategic industry training MoUs enabling joint Centre-of-Excellence laboratories in Cloud Observability and Embedded Automotive Validation.
      </p>
    </PageShell>
  )
}

function WorkshopsLeftPage() {
  return (
    <PageShell headerTag="Technical Seminars" pageNo="3" accent="#1B3B82" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#1B3B82] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Workshops &amp; Seminars Organised
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; Dept. of CSE conducted a hands-on workshop on <strong>Agentic AI &amp; Retrieval Architectures</strong> attended by 180+ pre-final year students with live cloud deployment labs.
        </p>
        <p>
          &bull; Dept. of ECE &amp; EEE organized an industry colloquium on <strong>VLSI Physical Design &amp; RISC-V Verification</strong> featuring principal silicon architects.
        </p>
        <p>
          &bull; Dept. of Mechanical Engineering hosted a 3-day CAD/CAM &amp; Additive Manufacturing boot camp showcasing functional rapid-prototyping assemblies.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="border border-slate-200 bg-[#FAF8F3] p-3 rounded-md">
          <p className="font-sans font-bold text-[10px] text-[#1B3B82]">Cloud Native Systems</p>
          <p className="font-serif text-[9.5px] text-slate-700 mt-1">Kubernetes observability workshop led by DevOps leads.</p>
        </div>
        <div className="border border-slate-200 bg-[#FAF8F3] p-3 rounded-md">
          <p className="font-sans font-bold text-[10px] text-[#0F766E]">Smart Grid &amp; EV Tech</p>
          <p className="font-serif text-[9.5px] text-slate-700 mt-1">Battery management &amp; telemetry colloquium for circuit clusters.</p>
        </div>
      </div>
    </PageShell>
  )
}

function IndustrialVisitsRightPage() {
  return (
    <PageShell headerTag="Field Visits" pageNo="4" accent="#1B3B82">
      <div className="bg-[#FCE7CF] border-l-4 border-[#1B3B82] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Industrial Visits &amp; Field Insights
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; 6th-semester Electronics &amp; Telecommunication students visited <strong>ISRO Telemetry, Tracking &amp; Command Network (ISTRAC)</strong> to observe orbital mission control workflows.
        </p>
        <p>
          &bull; Computer Science cohorts toured <strong>HPE Enterprise Innovation Hub</strong>, exploring liquid-cooled AI server racks and high-speed fabric switches.
        </p>
        <p>
          &bull; Civil Engineering students inspected smart structural health sensors along Bengaluru Metro elevated viaduct corridors.
        </p>
      </div>
      <div className="border border-slate-200 bg-[#FAF8F3] p-3.5 rounded-md">
        <p className="font-sans font-bold text-[10px] text-[#0F1B33] uppercase tracking-wide mb-1">Experiential Learning Impact</p>
        <p className="font-serif text-[10px] leading-relaxed text-[#374151]">
          340+ students gained direct exposure to live industrial testbeds, quality assurance standards, and instrumentation safety protocols.
        </p>
      </div>
    </PageShell>
  )
}

function JournalPubsLeftPage() {
  return (
    <PageShell headerTag="Journal Research" pageNo="5" accent="#4338CA" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#4338CA] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        International Journal Publications
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Dr. Muneshwara M S</strong>, &ldquo;AURA-Net: Deep Learning Framework for Print-and-Capture Resistant Image Watermarking,&rdquo; <em>IEEE Access</em>, Vol. 14, 2026.{' '}
          <span className="inline-block px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 font-sans text-[8px] font-bold rounded-xs">
            SCOPUS Q1
          </span>
        </p>
        <p>
          &bull; <strong>Jyothi E. Singh</strong>, &ldquo;Organizational Sustainability of Social Enterprises,&rdquo; <em>Journal of Entrepreneurship in Emerging Economies</em>, Emerald Publishing, 2026.
        </p>
        <p>
          &bull; <strong>Vinod B R et al.</strong>, &ldquo;Behaviour of Laterally Loaded Tapered Pile Groups in Layered Soils,&rdquo; <em>Geotechnical &amp; Geological Engineering</em>, Springer.
        </p>
        <p>
          &bull; <strong>Dr. Meghana P</strong>, &ldquo;Adaptive Transformer Attention for Low-Dose Medical Imaging,&rdquo; <em>Biomedical Signal Processing &amp; Control</em>, Elsevier.
        </p>
      </div>
    </PageShell>
  )
}

function ConferenceBookRightPage() {
  return (
    <PageShell headerTag="Proceedings & Books" pageNo="6" accent="#4338CA">
      <div className="bg-[#FCE7CF] border-l-4 border-[#4338CA] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        IEEE Conferences &amp; Book Chapters
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Dr. Anitha R &amp; Team</strong> presented &ldquo;Federated Intrusion Detection for Industrial Edge Gateways&rdquo; at <em>IEEE COMSNETS</em>, Bengaluru.
        </p>
        <p>
          &bull; <strong>Prof. Raghavendra H</strong> contributed Chapter 7, <em>&ldquo;Edge TPU Compiler Optimizations&rdquo;</em> in Springer Lecture Notes in Networks &amp; Systems.
        </p>
        <p>
          &bull; <strong>Dr. Sowmya V</strong> co-authored &ldquo;Multi-Modal Sensor Fusion for Autonomous Campus Mobility&rdquo; in <em>IEEE CONECCT</em> proceedings.
        </p>
      </div>
      <div className="flex items-center gap-3 border border-slate-200 bg-[#FAF8F3] p-3.5 rounded-md">
        <BookOpen size={22} className="text-[#4338CA] shrink-0" />
        <p className="font-serif text-[10px] leading-relaxed text-[#374151]">
          Over <strong>42 indexed papers</strong> logged across Scopus, Web of Science, and IEEE Xplore repositories during this editorial cycle.
        </p>
      </div>
    </PageShell>
  )
}

function PatentsLeftPage() {
  return (
    <PageShell headerTag="Intellectual Property" pageNo="7" accent="#0F766E" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#0F766E] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Patents Published / Granted
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Dr. Shivakumara T</strong> (Dept. of MCA) has been granted an Indian Patent titled <em>&ldquo;AI-Enabled Automatic Logistics Trolley&rdquo;</em> by the Intellectual Property Office of India.
        </p>
        <p>
          &bull; <strong>Dr. Rajesh N &amp; Team</strong> (Dept. of ECE) published a utility patent on <em>Low-Power Edge LoRa Agricultural Telemetry Node</em>.
        </p>
        <p>
          &bull; <strong>Prof. Divya M (CSE)</strong> filed a design &amp; software patent for <em>Real-Time Braille Translation Wearables</em> developed in collaboration with BICEP student fellows.
        </p>
      </div>
      <div className="border border-emerald-200 bg-emerald-50/60 p-3 rounded-md font-sans text-[9.5px] text-emerald-900 font-semibold">
        IPR Cell Monthly Tally: 3 Granted Patents &bull; 7 Published Filings
      </div>
    </PageShell>
  )
}

function GrantsConsultancyRightPage() {
  return (
    <PageShell headerTag="Funded Research" pageNo="8" accent="#0F766E">
      <div className="bg-[#FCE7CF] border-l-4 border-[#0F766E] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Research Grants &amp; Seed Funding
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; Institutional seed money grants totaling <strong>₹12+ Lakhs</strong> awarded across ECE, ETE, CSE, MCA, and Civil Engineering Principal Investigators.
        </p>
        <p>
          &bull; VGST &amp; KSCST funded student-faculty teams delivered working water-quality telemetry prototypes for rural Karnataka panchayat monitoring.
        </p>
      </div>
      <div className="bg-[#FCE7CF] border-l-4 border-[#0F766E] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Industry Consultancy Milestones
      </div>
      <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        &bull; Dept. of Civil &amp; Mechanical completed structural non-destructive evaluation consultancy projects for Bengaluru infrastructure contractors.
      </p>
    </PageShell>
  )
}

function FacultyHonorsLeftPage() {
  return (
    <PageShell headerTag="Faculty Honors" pageNo="9" accent="#4338CA" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#4338CA] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Faculty Achievements &amp; Recognitions
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Dr. Kavitha S (ISE)</strong> received the Best Track Paper Award at the IEEE International Conference on Sustainable Computing.
        </p>
        <p>
          &bull; <strong>Prof. Maheshwar K (CSE)</strong> appointed Editorial Reviewer for <em>Elsevier Expert Systems with Applications</em>.
        </p>
        <p>
          &bull; <strong>Dr.Pradeep D (EEE)</strong> honored with the Young Engineering Educator Citation by ISTE Karnataka Chapter.
        </p>
      </div>
      <div className="flex items-center gap-3 border border-slate-200 bg-[#FAF8F3] p-3.5 rounded-md">
        <GraduationCap size={22} className="text-[#4338CA] shrink-0" />
        <p className="font-serif text-[10px] leading-relaxed text-[#374151]">
          Faculty across 9 departments led BoS curriculum modernization aligned with NEP 2020 &amp; industry micro-credentials.
        </p>
      </div>
    </PageShell>
  )
}

function CertificationsRightPage() {
  return (
    <PageShell headerTag="NPTEL & SWAYAM" pageNo="10" accent="#4338CA">
      <div className="bg-[#FCE7CF] border-l-4 border-[#4338CA] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        NPTEL / SWAYAM &amp; Global Certifications
      </div>
      <div className="grid grid-cols-2 gap-3 py-1">
        <div className="border border-slate-200 bg-[#FAF8F3] p-3 rounded-md text-center">
          <Sparkles size={20} className="mx-auto text-[#C9962C] mb-1" />
          <p className="font-sans font-bold text-[10.5px] text-[#1B3B82]">18+ Elite Silver</p>
          <p className="font-sans text-[8.5px] text-slate-600">NPTEL Faculty Toppers</p>
        </div>
        <div className="border border-slate-200 bg-[#FAF8F3] p-3 rounded-md text-center">
          <ShieldCheck size={20} className="mx-auto text-[#0F766E] mb-1" />
          <p className="font-sans font-bold text-[10.5px] text-[#1B3B82]">AWS &amp; Azure Leads</p>
          <p className="font-sans text-[8.5px] text-slate-600">Certified Cloud Educators</p>
        </div>
      </div>
      <div className="space-y-2.5 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; Faculty completed specialized 12-week IIT Madras &amp; IIT Bombay NPTEL tracks in <em>Deep Reinforcement Learning</em>, <em>Cryptography</em>, and <em>Sustainable Manufacturing</em>.
        </p>
        <p>
          &bull; Every certification record is verified directly inside the BMSIT&amp;M CNMS Registry with credential IDs.
        </p>
      </div>
    </PageShell>
  )
}

function StudentAchievementsLeftPage() {
  return (
    <PageShell headerTag="Student Honours" pageNo="11" accent="#0F766E" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#0F766E] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Student Achievements &amp; National Hackathons
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Team Byte (ECE)</strong> secured 5th place nationally in <em>Wirewizard</em> at Prometeo&rsquo;26 hosted by IIT Jodhpur.
        </p>
        <p>
          &bull; <strong>Poorvi M Suresh (CSE)</strong> received the IEEE AESS Certificate of Excellence for aerospace embedded telemetry innovation.
        </p>
        <p>
          &bull; <strong>Team CivicPulse (AIML)</strong> emerged finalists at Smart India Hackathon with an automated urban drainage flood-warning model.
        </p>
      </div>
      <div className="border border-slate-200 bg-[#FAF8F3] p-3.5 rounded-md flex items-center gap-3">
        <Award size={22} className="text-[#C9962C] shrink-0" />
        <p className="font-serif text-[10px] leading-relaxed text-[#374151]">
          Over 26 student teams represented BMSIT&amp;M across IIT, NIT, and IEEE national engineering competitions this semester.
        </p>
      </div>
    </PageShell>
  )
}

function StudentStartupsRightPage() {
  return (
    <PageShell headerTag="Student Innovation" pageNo="12" accent="#0F766E">
      <div className="bg-[#FCE7CF] border-l-4 border-[#0F766E] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Entrepreneurship &amp; Prototype Grants
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; Four undergraduate student startups incubated at <strong>BICEP</strong> cleared MVP validation under Karnataka Startup Elevate seed track.
        </p>
        <p>
          &bull; Student open-source contributors shipped accessibility plugins adopted across regional college libraries.
        </p>
        <p>
          &bull; Final-year interdisciplinary capstone teams filed joint utility applications in clean-water IoT sensing and assistive robotics.
        </p>
      </div>
      <div className="border border-teal-200 bg-teal-50/50 p-3 rounded-md font-sans text-[9.5px] text-teal-900 font-semibold">
        Student Innovation Showcase &bull; 14 Live Incubated Prototypes
      </div>
    </PageShell>
  )
}

function FdpLeftPage() {
  return (
    <PageShell headerTag="Faculty Development" pageNo="13" accent="#B45309" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#B45309] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Faculty Development Programmes (FDP)
      </div>
      <div className="space-y-3 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; Five-day FDP on <em>&ldquo;Next-Gen EV Innovation: Mechanical, Electrical &amp; AI Systems&rdquo;</em> jointly conducted with CPRI &amp; Siemens experts for 100+ participants.
        </p>
        <p>
          &bull; Interdisciplinary ATAL-sponsored workshop on Generative AI curriculum integration completed with 45 external faculty delegates.
        </p>
        <p>
          &bull; Pedagogical Workshop on Outcome-Based Education (OBE) &amp; NBA Rubric Analytics conducted by IQAC BMSIT&amp;M.
        </p>
      </div>
    </PageShell>
  )
}

function AlumniRightPage() {
  return (
    <PageShell headerTag="Alumni Connect" pageNo="14" accent="#B45309">
      <div className="bg-[#FCE7CF] border-l-4 border-[#B45309] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Alumni Interaction &amp; Mentorship
      </div>
      <div className="flex items-start gap-3 border border-slate-200 bg-[#FAF8F3] p-3.5 rounded-md">
        <Users size={22} className="text-[#B45309] shrink-0 mt-0.5" />
        <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937]">
          Alumni Engineering Leaders from <strong>PayPal, ReBIT, and Cognizant</strong> mentored 3rd-year cohorts on distributed system architecture, cloud readiness, and technical interviews.
        </p>
      </div>
      <div className="space-y-2.5 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; <strong>Lt. Col K. Arjun</strong> (Distinguished Alumnus) addressed NCC cadets and engineering freshmen on discipline and service leadership.
        </p>
        <p>
          &bull; Alumni Entrepreneurship Fireside brought early-stage founders back to Yelahanka campus for live product critiques.
        </p>
      </div>
    </PageShell>
  )
}

function SportsClubsLeftPage() {
  return (
    <PageShell headerTag="Sports & Clubs" pageNo="15" accent="#1B3B82" isLeft>
      <div className="bg-[#FCE7CF] border-l-4 border-[#1B3B82] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Sports, NCC &amp; Club Activities
      </div>
      <div className="grid grid-cols-2 gap-3 py-1">
        <div className="border border-slate-200 bg-[#FAF8F3] p-3 text-center rounded-md">
          <Award size={20} className="mx-auto text-[#C9962C] mb-1" />
          <p className="font-sans font-bold text-[10px] text-[#1B3B82]">Cricket &mdash; South Zone</p>
          <p className="font-sans text-[8.5px] text-slate-600">All-India Qualifier</p>
        </div>
        <div className="border border-slate-200 bg-[#FAF8F3] p-3 text-center rounded-md">
          <Award size={20} className="mx-auto text-[#0F766E] mb-1" />
          <p className="font-sans font-bold text-[10px] text-[#1B3B82]">NCC &amp; State Karate</p>
          <p className="font-sans text-[8.5px] text-slate-600">Under-21 Medalists</p>
        </div>
      </div>
      <div className="space-y-2.5 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; IEEE Student Branch &amp; Google Developer Groups hosted a 24-hour civic-tech sprint with 240+ campus participants.
        </p>
        <p>
          &bull; NSS &amp; Eco Club organized rural digital literacy camps across Yelahanka taluk schools.
        </p>
      </div>
    </PageShell>
  )
}

function PlacementsRightPage() {
  return (
    <PageShell headerTag="Placements" pageNo="16" accent="#1B3B82">
      <div className="bg-[#FCE7CF] border-l-4 border-[#1B3B82] px-3 py-1 font-serif font-bold text-xs text-[#0F1B33]">
        Placement &amp; Industry Advisory Board
      </div>
      <div className="flex items-start gap-3 border border-slate-200 bg-[#FAF8F3] p-3.5 rounded-md">
        <Briefcase size={22} className="text-[#1B3B82] shrink-0 mt-0.5" />
        <p className="font-serif text-[10.5px] leading-relaxed text-[#1F2937]">
          Departmental BoS &amp; Industry Advisory Board meetings finalized Scheme 2025 industry-aligned electives, paid internship tracks, and placement readiness sprints.
        </p>
      </div>
      <div className="space-y-2.5 font-serif text-[10.5px] leading-relaxed text-[#1F2937] text-justify">
        <p>
          &bull; Campus recruitment drives recorded strong offers across Cloud Platform Engineering, VLSI Verification, and Full-Stack AI roles.
        </p>
        <p>
          &bull; Pre-placement coding &amp; aptitude academies trained 600+ graduating students with mock industry panels.
        </p>
      </div>
    </PageShell>
  )
}

function OfficialBackCoverRight() {
  return (
    <div className="relative w-full h-full bg-white flex flex-col justify-between overflow-hidden select-none">
      {/* Right Spine Binding Shadow */}
      <div
        className="absolute inset-y-0 right-0 w-3.5 z-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(270deg, rgba(15,23,42,0.20) 0%, rgba(255,255,255,0.25) 45%, rgba(15,23,42,0.10) 78%, transparent 100%)',
        }}
      />

      <div className="bg-[#EBE5CE] px-5 py-4 flex items-center justify-end gap-3 shrink-0 border-b border-slate-200/70">
        <div className="text-right font-sans leading-none">
          <span className="text-base font-extrabold text-[#C02026] block">BMS</span>
          <span className="text-[9.5px] font-extrabold text-[#1B3B82] uppercase tracking-tight">
            Institute of Technology and Management
          </span>
        </div>
        <img src={BMS_LOGO_DATA_URL} alt="Crest" className="w-11 h-11 object-contain bg-white p-0.5 rounded-xs shadow-xs" />
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <img src={BACKCOVER_PHOTO_DATA_URL} alt="BMSIT Aerial Campus" className="w-full h-full object-cover" />
      </div>

      <div className="bg-[#74BA94] px-5 py-4 flex items-center justify-between gap-3 text-[#111827] font-sans shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <img src={BMS_LOGO_DATA_URL} alt="Crest" className="w-11 h-11 object-contain shrink-0" />
          <div className="leading-tight min-w-0 space-y-0.5">
            <p className="text-[11px] font-extrabold text-[#C02026]">
              BMS <span className="text-[#1B3B82]">INSTITUTE OF TECH &amp; MGMT</span>
            </p>
            <p className="text-[9px] font-medium truncate">
              Doddaballapur Main Road, Yelahanka, Bengaluru - 560119
            </p>
            <p className="text-[9px] font-semibold">
              Ph: 080-2952 1171 &bull; principal@bmsit.in &bull; www.bmsit.ac.in
            </p>
          </div>
        </div>
        <div className="w-14 h-14 bg-white p-1.5 rounded-xs shrink-0 flex items-center justify-center border border-slate-300 shadow-xs">
          <svg viewBox="0 0 11 11" className="w-full h-full">
            <rect width="11" height="11" fill="#fff" />
            <rect x="1" y="1" width="3" height="3" fill="#111827" />
            <rect x="7" y="1" width="3" height="3" fill="#111827" />
            <rect x="1" y="7" width="3" height="3" fill="#111827" />
            <rect x="5" y="5" width="2" height="2" fill="#111827" />
            <rect x="8" y="8" width="2" height="2" fill="#111827" />
          </svg>
        </div>
      </div>
    </div>
  )
}

/**
 * Centered Tall Portrait 3D Page-Turning BMSIT&M Newsletter Book (10 leaves / 20 pages across 11 spreads).
 * Clean distraction-free showcase with slow, smooth page-turn timing and side navigation arrows.
 */
export default function NewsletterFlipBook({ externalJump = null }) {
  const totalLeaves = 10
  const [turned, setTurned] = useState(0)
  const [activeFlippingLeaf, setActiveFlippingLeaf] = useState(null)
  const [autoPlay, setAutoPlay] = useState(() => {
    if (typeof window === 'undefined') return false
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  })
  const [isPausedByHover, setIsPausedByHover] = useState(false)
  const dragStartX = useRef(null)
  const flipTimerRef = useRef(null)
  const introTimerRef = useRef(null)
  const turnedRef = useRef(turned)
  turnedRef.current = turned

  const goToSpread = useCallback((target) => {
    const clamped = Math.max(0, Math.min(totalLeaves, target))
    setTurned((prev) => {
      if (prev === clamped) return prev
      const movingLeaf = clamped > prev ? prev : clamped
      setActiveFlippingLeaf(movingLeaf)
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current)
      flipTimerRef.current = setTimeout(() => setActiveFlippingLeaf(null), 1750)
      return clamped
    })
  }, [])

  // Calm entrance: show centered Cover briefly, then slowly swing open into Editorial & TOC
  useEffect(() => {
    if (!autoPlay) {
      setTurned(1)
      return undefined
    }
    introTimerRef.current = setTimeout(() => {
      goToSpread(1)
    }, 1600)
    return () => {
      if (introTimerRef.current) clearTimeout(introTimerRef.current)
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Unhurried, slow auto-flip pacing (6.5s interval for relaxed 1.75s turns)
  useEffect(() => {
    if (!autoPlay || isPausedByHover) return undefined
    const interval = setInterval(() => {
      setTurned((prev) => {
        const next = prev >= totalLeaves ? 0 : prev + 1
        const movingLeaf = next > prev ? prev : Math.min(prev, next)
        setActiveFlippingLeaf(movingLeaf)
        if (flipTimerRef.current) clearTimeout(flipTimerRef.current)
        flipTimerRef.current = setTimeout(() => setActiveFlippingLeaf(null), 1750)
        return next
      })
    }, 6500)
    return () => clearInterval(interval)
  }, [autoPlay, isPausedByHover])

  // Keyboard ArrowLeft / ArrowRight navigation
  useEffect(() => {
    const handleKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowRight') {
        if (introTimerRef.current) clearTimeout(introTimerRef.current)
        setAutoPlay(false)
        goToSpread(turnedRef.current + 1)
      } else if (e.key === 'ArrowLeft') {
        if (introTimerRef.current) clearTimeout(introTimerRef.current)
        setAutoPlay(false)
        goToSpread(turnedRef.current - 1)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [goToSpread])

  // Allow external Edition Mosaic pills on the Homepage to jump directly into any spread
  useEffect(() => {
    if (!externalJump || typeof externalJump.spread !== 'number') return
    if (introTimerRef.current) clearTimeout(introTimerRef.current)
    setAutoPlay(false)
    goToSpread(externalJump.spread)
  }, [externalJump, goToSpread])

  const stepPrev = () => {
    if (introTimerRef.current) clearTimeout(introTimerRef.current)
    setAutoPlay(false)
    goToSpread(turned - 1)
  }

  const stepNext = () => {
    if (introTimerRef.current) clearTimeout(introTimerRef.current)
    setAutoPlay(false)
    goToSpread(turned + 1)
  }

  const handleTouchStart = (e) => {
    dragStartX.current = e.touches?.[0]?.clientX ?? null
  }

  const handleTouchEnd = (e) => {
    if (dragStartX.current == null) return
    const endX = e.changedTouches?.[0]?.clientX ?? dragStartX.current
    const diff = endX - dragStartX.current
    dragStartX.current = null
    if (Math.abs(diff) < 35) return
    if (introTimerRef.current) clearTimeout(introTimerRef.current)
    setAutoPlay(false)
    if (diff < 0) goToSpread(turned + 1)
    else goToSpread(turned - 1)
  }

  const centerSlidePercent = turned === 0 ? -25 : turned === totalLeaves ? 25 : 0

  const getLeafZ = (leafIndex) => {
    if (activeFlippingLeaf === leafIndex) return 60
    const isFlipped = leafIndex < turned
    return isFlipped ? leafIndex + 2 : totalLeaves - leafIndex + 15
  }

  const leaves = [
    { index: 0, front: <CoverFrontPage />, back: <EditorialLeftPage /> },
    {
      index: 1,
      front: (
        <TocRightPage
          onJumpToSpread={(sp) => {
            if (introTimerRef.current) clearTimeout(introTimerRef.current)
            setAutoPlay(false)
            goToSpread(sp)
          }}
        />
      ),
      back: <EventsLeftPage />,
    },
    { index: 2, front: <ResourcePersonRightPage />, back: <WorkshopsLeftPage /> },
    { index: 3, front: <IndustrialVisitsRightPage />, back: <JournalPubsLeftPage /> },
    { index: 4, front: <ConferenceBookRightPage />, back: <PatentsLeftPage /> },
    { index: 5, front: <GrantsConsultancyRightPage />, back: <FacultyHonorsLeftPage /> },
    { index: 6, front: <CertificationsRightPage />, back: <StudentAchievementsLeftPage /> },
    { index: 7, front: <StudentStartupsRightPage />, back: <FdpLeftPage /> },
    { index: 8, front: <AlumniRightPage />, back: <SportsClubsLeftPage /> },
    { index: 9, front: <PlacementsRightPage />, back: <OfficialBackCoverRight /> },
  ]

  return (
    <div
      className="w-full flex flex-col items-center select-none"
      onMouseEnter={() => setIsPausedByHover(true)}
      onMouseLeave={() => setIsPausedByHover(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Tall Portrait Centered 3D Book Stage */}
      <div className="book-stage relative w-full max-w-[1060px] h-[250px] sm:h-[400px] md:h-[485px] lg:h-[575px] xl:h-[625px] flex items-center justify-center overflow-visible">
        {/* Warm Spotlight Halo + Desk Shadow */}
        <div
          className="absolute inset-x-16 top-6 bottom-6 rounded-full blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(226, 183, 91, 0.24) 0%, transparent 72%)' }}
        />
        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[78%] h-12 rounded-full blur-2xl pointer-events-none"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.62)' }}
        />

        {/* Subtle Side Flip Arrows */}
        <button
          type="button"
          onClick={stepPrev}
          disabled={turned === 0}
          aria-label="Turn to previous page"
          className="flex absolute left-0 lg:left-2 z-50 h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 text-white shadow-xl backdrop-blur-md hover:border-[#FDE68A] hover:scale-105 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
          style={{ backgroundColor: 'rgba(11, 20, 42, 0.72)' }}
        >
          <ChevronLeft size={20} />
        </button>

        <button
          type="button"
          onClick={stepNext}
          disabled={turned === totalLeaves}
          aria-label="Turn to next page"
          className="flex absolute right-0 lg:right-2 z-50 h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 text-white shadow-xl backdrop-blur-md hover:border-[#FDE68A] hover:scale-105 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
          style={{ backgroundColor: 'rgba(11, 20, 42, 0.72)' }}
        >
          <ChevronRight size={20} />
        </button>

        {/* Responsive Proportional Scaler (base full book = 860px x 620px portrait A4 spread) */}
        <div className="scale-[0.38] sm:scale-[0.62] md:scale-[0.76] lg:scale-[0.90] xl:scale-[0.98] 2xl:scale-[1.03] origin-center">
          <div
            className="book-center-slide"
            style={{ transform: `translateX(${centerSlidePercent}%)` }}
          >
            <div className="book-desk-tilt relative w-[860px] h-[620px]">
              {/* Dark Navy Hardcover Binding Backplate when Book is Open */}
              {turned > 0 && turned < totalLeaves && (
                <div className="absolute -inset-x-3.5 -inset-y-2 rounded-2xl bg-gradient-to-b from-[#132247] to-[#0B152E] border border-[#D4A037]/60 shadow-[0_30px_75px_rgba(0,0,0,0.58)] pointer-events-none" />
              )}

              {/* Thick 10-Leaf Layered Paper Stack Edges */}
              {turned > 0 && turned < totalLeaves && (
                <>
                  <div
                    className="absolute left-0 top-1 bottom-1 w-1/2 -translate-x-3 rounded-l-lg border border-slate-300 shadow-sm pointer-events-none"
                    style={{
                      backgroundImage: 'repeating-linear-gradient(90deg, #EDE7DA 0px, #FFFFFF 2px, #DED7C8 3px)',
                    }}
                  />
                  <div
                    className="absolute right-0 top-1 bottom-1 w-1/2 translate-x-3 rounded-r-lg border border-slate-300 shadow-sm pointer-events-none"
                    style={{
                      backgroundImage: 'repeating-linear-gradient(90deg, #DED7C8 0px, #FFFFFF 2px, #EDE7DA 3px)',
                    }}
                  />
                </>
              )}

              {/* Closed Front Cover Thick Page Block Edge */}
              {turned === 0 && (
                <div
                  className="absolute left-1/2 right-0 top-1.5 bottom-1.5 translate-x-3.5 rounded-r-lg border border-slate-300 shadow-2xl pointer-events-none"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(90deg, #E2DBCD 0px, #FFFFFF 2px, #D6CFC1 3px)',
                  }}
                />
              )}

              {/* Closed Back Cover Thick Page Block Edge */}
              {turned === totalLeaves && (
                <div
                  className="absolute left-0 right-1/2 top-1.5 bottom-1.5 -translate-x-3.5 rounded-l-lg border border-slate-300 shadow-2xl pointer-events-none"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(90deg, #D6CFC1 0px, #FFFFFF 2px, #E2DBCD 3px)',
                  }}
                />
              )}

              {/* Center Spine Gutter Crease */}
              {turned > 0 && turned < totalLeaves && (
                <div
                  className="absolute left-1/2 top-0 bottom-0 w-9 -translate-x-1/2 z-40 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.16) 44%, rgba(15,23,42,0.28) 50%, rgba(15,23,42,0.14) 56%, rgba(15,23,42,0) 100%)',
                  }}
                />
              )}

              {/* 10 Double-Sided Physical Pages (20 Page Faces Total) */}
              {leaves.map((leaf) => {
                const isFlipped = leaf.index < turned
                const isFlipping = activeFlippingLeaf === leaf.index
                const isTopRight = !isFlipped && leaf.index === turned
                const isTopLeft = isFlipped && leaf.index === turned - 1

                return (
                  <div
                    key={leaf.index}
                    style={{ zIndex: getLeafZ(leaf.index) }}
                    className={`book-leaf absolute top-0 bottom-0 left-1/2 w-1/2 ${
                      isFlipped ? 'is-flipped' : ''
                    } ${isFlipping ? 'is-flipping' : ''} ${
                      isTopRight ? 'is-top-right' : ''
                    } ${isTopLeft ? 'is-top-left' : ''}`}
                  >
                    {/* FRONT FACE */}
                    <div
                      onClick={stepNext}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          stepNext()
                        }
                      }}
                      aria-label={`Turn to next spread from leaf ${leaf.index + 1}`}
                      className="book-backface-hidden absolute inset-0 rounded-r-lg overflow-hidden border border-slate-300 bg-white shadow-[0_18px_45px_rgba(0,0,0,0.28)] cursor-pointer group"
                    >
                      {leaf.front}
                      <div
                        className="absolute bottom-0 right-0 w-14 h-14 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background:
                            'linear-gradient(315deg, rgba(226,183,91,0.38) 0%, rgba(255,255,255,0.92) 45%, rgba(148,163,184,0.35) 50%, transparent 56%)',
                        }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 w-9 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(15,23,42,0.16) 0%, rgba(15,23,42,0.05) 45%, transparent 100%)',
                        }}
                      />
                    </div>

                    {/* BACK FACE */}
                    <div
                      onClick={stepPrev}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          stepPrev()
                        }
                      }}
                      aria-label={`Turn back from leaf ${leaf.index + 1}`}
                      className="book-backface-hidden book-face-back absolute inset-0 rounded-l-lg overflow-hidden border border-slate-300 bg-white shadow-[0_18px_45px_rgba(0,0,0,0.28)] cursor-pointer group"
                    >
                      {leaf.back}
                      <div
                        className="absolute bottom-0 left-0 w-14 h-14 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background:
                            'linear-gradient(45deg, rgba(226,183,91,0.38) 0%, rgba(255,255,255,0.92) 45%, rgba(148,163,184,0.35) 50%, transparent 56%)',
                        }}
                      />
                      <div
                        className="absolute inset-y-0 right-0 w-9 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(270deg, rgba(15,23,42,0.16) 0%, rgba(15,23,42,0.05) 45%, transparent 100%)',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Frosted Obsidian Capsule for Reading Progress Track & Compact Controls */}
      <div
        className="relative z-20 w-full max-w-[470px] mx-auto mt-4 px-4 py-2 rounded-xl border border-white/20 shadow-xl backdrop-blur-md"
        style={{ backgroundColor: 'rgba(9, 17, 36, 0.88)' }}
      >
        <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
          <span className="truncate pr-3 text-[#FDE68A]">{SPREAD_LABELS[turned]}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-slate-200 tabular-nums text-[10px]">
              {turned + 1} / {totalLeaves + 1}
            </span>
            <button
              type="button"
              onClick={() => {
                if (introTimerRef.current) clearTimeout(introTimerRef.current)
                setAutoPlay(false)
                goToSpread(0)
              }}
              disabled={turned === 0}
              title="Reset to Front Cover"
              aria-label="Reset to Front Cover"
              className="p-1 rounded-full border border-white/20 text-white hover:border-[#FDE68A] disabled:opacity-30 transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
            >
              <RotateCcw size={11} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (introTimerRef.current) clearTimeout(introTimerRef.current)
                if (turned === totalLeaves) goToSpread(0)
                setAutoPlay((v) => !v)
              }}
              title={autoPlay ? 'Pause auto-flip' : 'Resume auto-flip'}
              aria-label={autoPlay ? 'Pause auto-flip' : 'Resume auto-flip'}
              className="p-1 rounded-full border border-white/20 text-[#FDE68A] hover:border-[#FDE68A] transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
            >
              {autoPlay ? <Pause size={11} /> : <Play size={11} />}
            </button>
          </div>
        </div>
        <div
          className="h-[2.5px] w-full rounded-full overflow-hidden"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.16)' }}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C9962C] via-[#FDE68A] to-[#2DD4BF] transition-all duration-700 ease-out"
            style={{ width: `${Math.round((turned / totalLeaves) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
