import React, { useMemo } from 'react'
import { BookOpen, Eye } from 'lucide-react'
import collegeLogo from '../../assets/college-logo.jpg'
import { BMS_LOGO_DATA_URL, BMS_CAMPUS_PHOTO_DATA_URL } from '../../assets/coverAssets'
import { FOUNDER_1_DATA_URL, FOUNDER_2_DATA_URL, PRINCIPAL_DATA_URL } from '../../assets/mastheadAssets'
import { BACKCOVER_PHOTO_DATA_URL } from '../../assets/backcoverAssets'

export const photoSrc = (url) => {
  if (!url) return ''
  if (/^https?:\/\//i.test(url) || String(url).startsWith('data:')) return url
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
  return `${base}${String(url).startsWith('/') ? '' : '/'}${url}`
}

export const MOMENTUM_SECTIONS = [
  {
    key: 'MOU',
    title: 'Memorandum of Understanding',
    matches: (it) =>
      it.category === 'MOU' ||
      it.type === 'MOU' ||
      String(it.section || '').toLowerCase().includes('understanding') ||
      String(it.category || '').toLowerCase().includes('mou'),
  },
  {
    key: 'EVENTS_CONDUCTED',
    title: 'Events Conducted',
    matches: (it) =>
      it.category === 'EVENTS_CONDUCTED' ||
      it.type === 'EVENT' ||
      it.category === 'HEC_EVENT' ||
      it.category === 'HEFC_EVENT' ||
      it.category === 'Event' ||
      !it.category,
  },
  {
    key: 'RESOURCE_PERSON',
    title: 'Faculty as Resource Person',
    matches: (it) =>
      it.category === 'RESOURCE_PERSON' ||
      String(it.category || '').toLowerCase().includes('resource'),
  },
  {
    key: 'RESEARCH_FUNDING',
    title: 'Research Funding & Grants',
    matches: (it) =>
      it.category === 'COLLABORATIVE_RESEARCH' ||
      it.category === 'GRANT' ||
      it.category === 'RESEARCH_FUNDING',
  },
  {
    key: 'FACULTY_ACHIEVEMENTS',
    title: 'Faculty Achievements & Awards',
    matches: (it) =>
      it.type === 'ACHIEVEMENT' ||
      it.category === 'FACULTY_AWARD' ||
      it.category === 'AWARD' ||
      it.category === 'ACHIEVEMENT',
  },
  {
    key: 'STUDENT_ACHIEVEMENT',
    title: 'Students Achievements',
    matches: (it) =>
      it.category === 'STUDENT_ACHIEVEMENT' ||
      String(it.category || '').toLowerCase().includes('student_achievement'),
  },
  {
    key: 'WORKSHOP_ORGANIZED',
    title: 'Student Workshops Conducted / Organised',
    matches: (it) =>
      it.category === 'WORKSHOP_ORGANIZED' ||
      it.category === 'PROFESSIONAL_ACTIVITY' ||
      it.category === 'INDUSTRIAL_VISIT',
  },
  {
    key: 'FDP_ORGANIZED',
    title: 'Faculty Development Programmes (FDP) Organised',
    matches: (it) =>
      it.category === 'FDP_ORGANIZED' ||
      String(it.category || '').toLowerCase().includes('fdp'),
  },
  {
    key: 'PUBLICATIONS',
    title: 'International Journal / Conference / Book Publications',
    matches: (it) => it.type === 'PUBLICATION' || it.category === 'PUBLICATION',
  },
  {
    key: 'PATENTS',
    title: 'Patent Granted / Published',
    matches: (it) => it.type === 'PATENT' || it.category === 'PATENT',
  },
  {
    key: 'ALUMNI_INTERACTION',
    title: 'Alumni Interaction',
    matches: (it) => it.category === 'ALUMNI_INTERACTION',
  },
  {
    key: 'CLUB_ACTIVITIES',
    title: 'Club & BICEP Activities',
    matches: (it) => it.category === 'CLUB_ACTIVITY' || it.category === 'BICEP_ACTIVITY',
  },
  {
    key: 'SPORTS_NCC',
    title: 'Sports and NCC / NSS Activities',
    matches: (it) =>
      it.category === 'SPORTS_NCC' ||
      it.category === 'SPORTS' ||
      it.category === 'NCC' ||
      it.category === 'NSS',
  },
  {
    key: 'PLACEMENT_ACTIVITIES',
    title: 'Placement Activities',
    matches: (it) => it.category === 'PLACEMENT_ACTIVITY',
  },
  {
    key: 'OTHER_ACTIVITIES',
    title: 'Other Departmental Activities & Certifications',
    matches: (it) => it.type === 'NPTEL' || it.category === 'OTHER' || it.category === 'NPTEL',
  },
]

export function groupActivitiesByMomentum(items = []) {
  const grouped = {}
  MOMENTUM_SECTIONS.forEach((sec) => {
    grouped[sec.key] = { key: sec.key, title: sec.title, items: [] }
  })

  items.forEach((item) => {
    let matchedKey = null
    for (const sec of MOMENTUM_SECTIONS) {
      if (sec.matches(item)) {
        matchedKey = sec.key
        break
      }
    }
    if (!matchedKey) matchedKey = 'OTHER_ACTIVITIES'
    grouped[matchedKey].items.push(item)
  })

  return MOMENTUM_SECTIONS.map((sec) => grouped[sec.key]).filter((sec) => sec.items.length > 0)
}

export default function FormattedBmsitReportDocument({
  title = 'BMSIT&M Monthly Newsletter Report',
  subtitle = '',
  items = [],
  clusters = [],
  volume = 12,
  issue = '02',
  monthYear = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
}) {
  const momentumGroups = useMemo(() => groupActivitiesByMomentum(items), [items])

  return (
    <div className="mx-auto w-full max-w-[210mm] bg-[#F4F5F7] p-2 sm:p-6 space-y-8 font-serif print:p-0 print:space-y-0 print:bg-white text-gray-900">
      {/* =========================================================================
          PAGE 1: COVER PAGE
          ========================================================================= */}
      <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-8 sm:p-12 min-h-[297mm] flex flex-col justify-between print:border-none print:shadow-none print:rounded-none print:p-8 print:break-after-page">
        {/* Top Institutional Crest Header */}
        <div className="text-center border-b-2 border-[#18224B] pb-4">
          <div className="flex items-center justify-center gap-4">
            <img
              src={BMS_LOGO_DATA_URL || collegeLogo}
              alt="BMS Crest"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
            />
            <div className="text-center">
              <h1 className="font-serif font-black text-xl sm:text-2xl text-[#18224B] tracking-tight leading-tight">
                BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT
              </h1>
              <p className="font-sans font-bold text-xs uppercase tracking-wide text-[#8F6317] mt-1">
                An Autonomous Institute Under VTU, Accredited by NBA and NAAC
              </p>
              <p className="font-sans text-[11px] text-gray-600">
                Avalahalli, Doddaballapur Main Road, Yelahanka, Bengaluru – 560119
              </p>
            </div>
          </div>
        </div>

        {/* Royal Blue / Purple Ribbon Banner */}
        <div className="bg-gradient-to-r from-[#18224B] to-[#2A3B82] text-white font-sans font-bold text-xs sm:text-sm uppercase tracking-wider px-6 py-2.5 rounded flex items-center justify-between shadow-sm my-4">
          <span>Volume - {volume}, Issue – {issue}</span>
          <span className="text-[#FCE8D5]">Monthly Newsletter / {monthYear}</span>
        </div>

        {/* Campus Photo Architecture Montage */}
        <div className="flex-1 flex flex-col items-center justify-center my-4">
          <div className="w-full border-2 border-[#C9962C] rounded-lg overflow-hidden shadow-md relative">
            <img
              src={BMS_CAMPUS_PHOTO_DATA_URL}
              alt="BMSIT&M Campus"
              className="w-full h-80 sm:h-96 md:h-[420px] object-cover block"
            />
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#18224B]/95 to-transparent p-5 text-white">
              <h2 className="font-serif font-bold text-lg sm:text-xl text-[#FBEBC9]">
                CAMPUS PULSE · ACADEMIC EXCELLENCE
              </h2>
              <p className="font-sans text-xs opacity-90">
                {title} {subtitle ? `— ${subtitle}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Cover Footer */}
        <div className="border-t-2 border-[#C9962C] pt-3 flex flex-col sm:flex-row items-center justify-between font-sans text-xs text-gray-600 gap-1">
          <span>&copy; BMS Institute of Technology & Management</span>
          <span className="font-semibold text-[#18224B]">www.bmsit.ac.in · principal@bmsit.in</span>
        </div>
      </div>

      {/* =========================================================================
          PAGE 2: EDITORIAL & TABLE OF CONTENTS
          ========================================================================= */}
      <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-8 sm:p-12 min-h-[297mm] flex flex-col justify-between print:border-none print:shadow-none print:rounded-none print:p-8 print:break-after-page print:break-before-page">
        {/* Founders Header */}
        <div className="border-b-2 border-[#18224B] pb-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="text-center w-28">
              <img
                src={FOUNDER_1_DATA_URL}
                alt="Late Sri B. M. Sreenivasaiah"
                className="w-16 h-20 object-cover rounded border border-[#C9962C] mx-auto block shadow-sm"
              />
              <p className="font-sans text-[10px] font-bold text-[#18224B] mt-1.5 leading-tight">
                Late Sri B. M. Sreenivasaiah
              </p>
              <p className="font-sans text-[9px] text-gray-500">Founder</p>
            </div>
            <div className="text-center flex-1 px-4">
              <h2 className="font-serif font-extrabold text-lg sm:text-xl text-[#18224B] tracking-wider">
                B.M.S. EDUCATIONAL TRUST
              </h2>
              <p className="font-sans text-xs font-bold text-[#8F6317] mt-1">
                BMS INSTITUTE OF TECHNOLOGY & MANAGEMENT
              </p>
              <p className="font-sans text-[11px] text-gray-500">
                Yelahanka, Bengaluru – 560119 · Accredited by NAAC with &lsquo;A&rsquo; Grade
              </p>
            </div>
            <div className="text-center w-28">
              <img
                src={FOUNDER_2_DATA_URL}
                alt="Late Sri B. S. Narayan"
                className="w-16 h-20 object-cover rounded border border-[#C9962C] mx-auto block shadow-sm"
              />
              <p className="font-sans text-[10px] font-bold text-[#18224B] mt-1.5 leading-tight">
                Late Sri B. S. Narayan
              </p>
              <p className="font-sans text-[9px] text-gray-500">Donor Trustee</p>
            </div>
          </div>
        </div>

        {/* Vision and Mission Box */}
        <div className="bg-[#FAF8F5] border border-[#E4E7EC] border-l-4 border-l-[#C9962C] rounded p-4 mb-4 font-sans">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs font-bold text-[#9A4B13] uppercase tracking-wide mb-1">Vision</h3>
              <p className="text-[11px] text-gray-700 leading-relaxed font-serif">
                To emerge as one of the finest technical institutions of higher learning, to develop engineering professionals who are technically competent, ethical and environment friendly for betterment of society.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#9A4B13] uppercase tracking-wide mb-1">Mission</h3>
              <p className="text-[11px] text-gray-700 leading-relaxed font-serif">
                1. Accomplish stimulating learning environment through high quality academic instruction, innovation and industry-institute interface. 2. Through collaborative research promote technology development and societal benefits. 3. Establish an effective governance and value-based education.
              </p>
            </div>
          </div>
        </div>

        {/* Presented by Principal */}
        <div className="flex items-center gap-4 bg-[#F0F4FA] border border-[#D0D5DD] rounded p-3 mb-4 font-sans">
          <img
            src={PRINCIPAL_DATA_URL}
            alt="Principal Dr. Sanjay H A"
            className="w-14 h-16 object-cover rounded border border-[#18224B]"
          />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8F6317]">Presented by</span>
            <h4 className="text-sm font-bold text-[#18224B]">Dr. Sanjay H A</h4>
            <p className="text-xs text-gray-600">Principal, BMS Institute of Technology & Management</p>
          </div>
        </div>

        {/* Table of Contents */}
        <div className="flex-1 mb-4 font-sans">
          <h3 className="text-xs font-bold text-[#18224B] uppercase tracking-wider border-b border-[#C9962C] pb-1.5 mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <BookOpen size={13} className="text-[#C9962C]" /> Table of Contents
            </span>
            <span className="text-[11px] font-normal text-gray-500">
              Total Curated Activities: <strong>{items.length}</strong>
            </span>
          </h3>
          <div className="border border-gray-200 rounded overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#18224B] text-white">
                  <th className="py-1.5 px-3 w-10 text-center border-r border-[#2A3B82]">#</th>
                  <th className="py-1.5 px-3">Momentum Category</th>
                  <th className="py-1.5 px-3 text-center w-20">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {momentumGroups.map((g, idx) => (
                  <tr key={g.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF8F5]'}>
                    <td className="py-1.5 px-3 text-center text-gray-500 font-semibold border-r border-gray-100">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 px-3 font-semibold text-[#18224B]">{g.title}</td>
                    <td className="py-1.5 px-3 text-center font-bold text-[#9A4B13]">{g.items.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Editorial Board Box */}
        <div className="bg-[#F4F6F8] border border-gray-300 rounded p-3 font-sans text-xs text-gray-700">
          <strong className="text-[#18224B] uppercase">Editorial Board:</strong> Chief Editor: <strong>Dr. Sanjay H A</strong> (Principal) · Editor: <strong>Dr. C. Kavitha</strong> (Dean, Academics) · Associate Editors: <strong>Dr. Ambika R</strong>, <strong>Dr. G. S. Anitha</strong>, <strong>Dr. Arun Kumar B R</strong> · Student Editors
        </div>
      </div>

      {/* =========================================================================
          PAGES 3+: DOUBLE-BORDERED ACTIVITY PAGES
          ========================================================================= */}
      <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-6 sm:p-10 min-h-[297mm] print:border-none print:shadow-none print:rounded-none print:p-6 print:break-before-page">
        {/* Outer double border framing every activity page */}
        <div className="border-[3px] border-double border-[#18224B] p-6 sm:p-8 rounded min-h-[275mm] flex flex-col justify-between">
          <div>
            {/* Running Header with Crest & College Address */}
            <div className="border-b-2 border-[#18224B] pb-3 mb-6 flex items-center gap-3.5 font-sans">
              <img
                src={BMS_LOGO_DATA_URL || collegeLogo}
                alt="BMS Crest"
                className="w-10 h-10 object-contain"
              />
              <div className="flex-1">
                <h4 className="font-serif font-black text-xs sm:text-sm text-[#18224B] uppercase tracking-wide">
                  BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT
                </h4>
                <p className="text-[10px] text-gray-600">
                  Avalahalli, Doddaballapur Main Road, Bengaluru – 560119 · www.bmsit.ac.in
                </p>
              </div>
            </div>

            {/* Activities grouped by Momentum */}
            {momentumGroups.length === 0 ? (
              <div className="py-16 text-center text-sm text-gray-500 font-sans">
                No activities reported for this period.
              </div>
            ) : (
              <div className="space-y-7">
                {momentumGroups.map((group) => (
                  <section key={group.key} className="space-y-3.5">
                    {/* Authentic Peach / Gold Category Banner */}
                    <div className="bg-[#FCE8D5] text-[#9A4B13] font-sans font-bold text-xs sm:text-sm px-3.5 py-1.5 rounded-sm uppercase tracking-wide border-l-4 border-l-[#C9962C]">
                      {group.title}
                    </div>

                    {/* Numbered Items */}
                    <div className="space-y-4 pl-2 sm:pl-3">
                      {group.items.map((item, idx) => (
                        <div key={item.id || idx} className="text-xs sm:text-[13px] leading-relaxed text-gray-900">
                          <div className="flex items-start gap-2.5">
                            <span className="font-bold text-[#9A4B13] text-sm leading-none mt-0.5 min-w-[20px]">
                              {idx + 1}.
                            </span>
                            <div className="flex-1 space-y-2">
                              {item.type === 'PUBLICATION' ? (
                                <p>
                                  <strong>
                                    {Array.isArray(item.authors) ? item.authors.join(', ') : item.facultyName || 'Faculty Member'}
                                  </strong>
                                  . &ldquo;{item.title}&rdquo; <em>{item.journalOrConference || item.description}</em>
                                  {item.doi && item.doi !== 'N/A' && `, DOI: ${item.doi}`}.
                                  {Array.isArray(item.indexing) && item.indexing.length > 0 && (
                                    <span className="ml-2 inline-block px-1.5 py-0.5 bg-rose-50 text-rose-800 border border-rose-200 rounded text-[10px] font-bold font-sans">
                                      {item.indexing.join(', ')}
                                    </span>
                                  )}
                                  {item.cluster && (
                                    <span className="ml-2 text-[11px] text-gray-500 font-sans">
                                      [{item.departmentName || ''} {item.cluster}]
                                    </span>
                                  )}
                                </p>
                              ) : item.type === 'PATENT' ? (
                                <p>
                                  <strong>
                                    {Array.isArray(item.inventors) && item.inventors.length > 0
                                      ? item.inventors.join(', ')
                                      : item.facultyName || 'Inventor'}
                                  </strong>
                                  {` has been ${item.grantStatus === 'GRANTED' || item.grantDate ? 'granted for' : 'published for'} a patent titled `}
                                  &ldquo;{item.title}&rdquo; {item.description}
                                  {item.grantDate
                                    ? ` (Granted on ${new Date(item.grantDate).toLocaleDateString()})`
                                    : item.filingDate
                                    ? ` (Filed: ${new Date(item.filingDate).toLocaleDateString()})`
                                    : ''}.
                                  {item.cluster && (
                                    <span className="ml-2 text-[11px] text-gray-500 font-sans">
                                      [{item.departmentName || ''} {item.cluster}]
                                    </span>
                                  )}
                                </p>
                              ) : (
                                <p>
                                  <strong>{item.title}</strong>
                                  {item.date && ` on ${new Date(item.date).toLocaleDateString()}`}. {item.description}
                                  {(item.facultyName || item.cluster) && (
                                    <span className="text-gray-500 font-sans text-xs">
                                      {' '}({item.facultyName || 'Faculty'}{item.cluster ? `, ${item.cluster}` : ''}{item.section ? ` - ${item.section}` : ''})
                                    </span>
                                  )}
                                </p>
                              )}

                              {/* Coordinator Remarks note if present */}
                              {item.coordinatorRemarks && (
                                <div className="text-[11px] font-semibold text-[#8F6317] bg-[#FBF3E7] px-2.5 py-0.5 rounded font-sans inline-block">
                                  Coordinator Note: {item.coordinatorRemarks}
                                </div>
                              )}

                              {/* Photo Gallery Grid matching reference PDF */}
                              {Array.isArray(item.photos) && item.photos.length > 0 && (
                                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl font-sans">
                                  {item.photos.map((photo, pIdx) => {
                                    const src = photoSrc(photo.url || photo)
                                    return (
                                      <div
                                        key={pIdx}
                                        className="border border-gray-200 rounded overflow-hidden bg-gray-50 shadow-sm"
                                      >
                                        <img
                                          src={src}
                                          alt={photo.caption || `Photograph ${pIdx + 1}`}
                                          className="w-full h-36 object-cover"
                                        />
                                        {photo.caption && (
                                          <div className="p-1.5 text-[11px] text-gray-700 bg-[#FAF8F5] border-t border-gray-200 text-center italic">
                                            {photo.caption}
                                          </div>
                                        )}
                                      </div>
                                    )
                                  })}
                                </div>
                              )}

                              {item.certificateUrl && (
                                <div>
                                  <a
                                    href={item.certificateUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8F6317] hover:underline font-sans"
                                  >
                                    <Eye size={12} /> View Certificate / Attached Paper
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* Running Footer */}
          <div className="border-t border-gray-200 pt-3 mt-8 flex items-center justify-between font-sans text-[11px] text-gray-500">
            <span>BMSIT&M Monthly Newsletter</span>
            <span className="font-bold text-[#18224B]">3 | Page</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PAGE 20: BACK COVER PAGE
          ========================================================================= */}
      <div className="bg-[#FAF8F5] border border-gray-200 shadow-sm rounded-xl p-8 sm:p-12 min-h-[297mm] flex flex-col justify-between print:border-none print:shadow-none print:rounded-none print:p-8 print:break-before-page">
        {/* Top Brand Banner */}
        <div className="text-center border-b-2 border-[#18224B] pb-4">
          <div className="flex items-center justify-center gap-3">
            <img
              src={BMS_LOGO_DATA_URL || collegeLogo}
              alt="BMS Crest"
              className="w-14 h-14 object-contain"
            />
            <div className="text-center">
              <h2 className="font-serif font-black text-lg sm:text-xl text-[#18224B]">
                BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT
              </h2>
              <p className="font-sans font-bold text-xs uppercase tracking-wide text-[#8F6317] mt-0.5">
                An Autonomous Institute Under VTU, Accredited by NBA and NAAC
              </p>
            </div>
          </div>
        </div>

        {/* Full Campus Aerial View */}
        <div className="flex-1 flex flex-col items-center justify-center my-6">
          <div className="w-full border-2 border-[#C9962C] rounded-lg overflow-hidden shadow-md">
            <img
              src={BACKCOVER_PHOTO_DATA_URL}
              alt="BMSIT&M Campus Aerial View"
              className="w-full h-80 sm:h-96 md:h-[420px] object-cover block"
            />
          </div>
        </div>

        {/* Contact and QR Code Box */}
        <div className="bg-white border border-gray-200 rounded-lg p-5 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm font-sans">
          <div className="flex-1 text-xs text-gray-700 leading-relaxed space-y-1">
            <h4 className="font-bold text-sm text-[#18224B] uppercase tracking-wide">
              Contact & Connect
            </h4>
            <p>
              <strong>B.M.S. INSTITUTE OF TECHNOLOGY & MANAGEMENT</strong>
            </p>
            <p>Post Box No. 6443, Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru – 560 119</p>
            <p>
              <strong>Phone:</strong> 080 - 68730444 &nbsp;|&nbsp; <strong>Email:</strong> principal@bmsit.in
            </p>
            <p>
              <strong>Website:</strong>{' '}
              <a href="https://bmsit.ac.in" target="_blank" rel="noreferrer" className="text-[#8F6317] font-bold hover:underline">
                www.bmsit.ac.in
              </a>
            </p>
            <p className="text-[11px] text-gray-500 pt-1">
              Follow us: <strong>@bmsit_m</strong> (LinkedIn · YouTube · Instagram · Facebook · X)
            </p>
          </div>

          <div className="text-center sm:pl-6 sm:border-l border-gray-200">
            <div className="w-20 h-20 bg-[#18224B] text-white rounded flex flex-col items-center justify-center font-bold text-[10px] p-2 mx-auto">
              <span className="text-2xl leading-none mb-1">&#9638;</span>
              <span>SCAN ME</span>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">bmsit.ac.in</p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center font-sans text-xs text-gray-500 pt-2">
          Published by BMS Institute of Technology and Management · All Rights Reserved
        </div>
      </div>
    </div>
  )
}
