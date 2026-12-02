import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns,
  Eye,
  FileText,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import settingsService from '../../services/settingsService'
import collegeLogo from '../../assets/college-logo.jpg'
import { BMS_LOGO_DATA_URL, BMS_CAMPUS_PHOTO_DATA_URL } from '../../assets/coverAssets'
import { FOUNDER_1_DATA_URL, FOUNDER_2_DATA_URL, PRINCIPAL_DATA_URL } from '../../assets/mastheadAssets'
import { BACKCOVER_PHOTO_DATA_URL } from '../../assets/backcoverAssets'
import { buildCitation, buildPatentStatement } from '../../utils/citation'

function publicationCitation(item) {
  const authors = Array.isArray(item.authors) && item.authors.length > 0
    ? item.authors
    : typeof item.authors === 'string' && item.authors.trim()
    ? [item.authors]
    : [item.facultyName || 'Faculty Member']
  return buildCitation({
    ...item,
    publicationType: item.publicationType || 'JOURNAL',
    venueName: item.venueName || item.journalOrConference,
    authors,
  })
}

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
      it.category === 'HEC_EVENT' ||
      it.category === 'HEFC_EVENT' ||
      it.category === 'Event' ||
      (!it.category && it.type === 'EVENT'),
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
    title: 'Faculty Achievements',
    matches: (it) =>
      it.type === 'ACHIEVEMENT' ||
      it.category === 'FACULTY_AWARD' ||
      it.category === 'AWARD' ||
      it.category === 'ACHIEVEMENT',
  },
  {
    key: 'STUDENT_ACHIEVEMENT',
    title: 'Student Achievements',
    matches: (it) =>
      it.category === 'STUDENT_ACHIEVEMENT' ||
      String(it.category || '').toLowerCase().includes('student_achievement'),
  },
  {
    key: 'WORKSHOP_ORGANIZED',
    title: 'Student Workshops/Events Conducted/ Organised',
    matches: (it) =>
      it.category === 'WORKSHOP_ORGANIZED' ||
      it.category === 'PROFESSIONAL_ACTIVITY' ||
      it.category === 'INDUSTRIAL_VISIT',
  },
  {
    key: 'FDP_ORGANIZED',
    title: 'Faculty FDP Organised',
    matches: (it) =>
      it.category === 'FDP_ORGANIZED' ||
      String(it.category || '').toLowerCase().includes('fdp'),
  },
  {
    key: 'PUBLICATIONS',
    title: 'International Journal/ Conference/Book Chapter/Book Publications',
    matches: (it) => it.type === 'PUBLICATION' || it.category === 'PUBLICATION',
  },
  {
    key: 'PATENTS',
    title: 'Patent Published/Granted',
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
    title: 'Sports & NCC Events',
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

export function cleanReportText(raw = '') {
  const normalized = String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\uF000-\uF0FF\u25A0-\u25FF]/g, ' ')
    .replace(/\u00A0/g, ' ')

  const lines = normalized.split('\n').map((line) =>
    line.replace(/^\s*[•●◦▪▫□➢➣➤■❖\-*]+\s*/g, '').trim()
  )

  const paragraphs = []
  let current = ''

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    // Drop standalone 1-2 digit page numbers left over from pasted Word/PDF docs
    if (/^\d{1,2}$/.test(line)) continue
    if (!line) {
      if (current) {
        paragraphs.push(current)
        current = ''
      }
      continue
    }
    if (!current) {
      current = line
    } else {
      // Join artificial mid-sentence line wraps cleanly
      current = `${current} ${line}`
    }
  }
  if (current) paragraphs.push(current)

  return paragraphs.join('\n').replace(/[ \t]{2,}/g, ' ').trim()
}

function itemFingerprint(item) {
  const raw =
    item.type === 'PUBLICATION'
      ? publicationCitation(item) || item.description || item.title
      : item.type === 'PATENT'
      ? buildPatentStatement(item) || item.description || item.title
      : `${isAutoReportTitle(item.title) ? '' : item.title || ''} ${item.description || ''}`
  return cleanReportText(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 180)
}

export function groupActivitiesByMomentum(items = []) {
  const grouped = {}
  MOMENTUM_SECTIONS.forEach((sec) => {
    grouped[sec.key] = { key: sec.key, title: sec.title, items: [], _seen: new Map() }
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

    const bucket = grouped[matchedKey]
    const fp = itemFingerprint(item)
    if (fp.length >= 25 && bucket._seen.has(fp)) {
      // Merge unique photos / remarks into the existing entry instead of duplicating it
      const existing = bucket._seen.get(fp)
      const incomingPhotos = Array.isArray(item.photos) ? item.photos : []
      if (incomingPhotos.length > 0) {
        const merged = [...(Array.isArray(existing.photos) ? existing.photos : [])]
        incomingPhotos.forEach((p) => {
          const pUrl = p?.url || p
          if (pUrl && !merged.some((m) => (m?.url || m) === pUrl)) merged.push(p)
        })
        existing.photos = merged
      }
      if (!existing.coordinatorRemarks && item.coordinatorRemarks) {
        existing.coordinatorRemarks = item.coordinatorRemarks
      }
      return
    }

    const cloned = { ...item }
    if (fp.length >= 25) bucket._seen.set(fp, cloned)
    bucket.items.push(cloned)
  })

  return MOMENTUM_SECTIONS.map((sec) => ({
    key: grouped[sec.key].key,
    title: grouped[sec.key].title,
    items: grouped[sec.key].items,
  })).filter((sec) => sec.items.length > 0)
}

function isAutoReportTitle(title = '') {
  return /\s-\s\d{4}-\d{2}-\d{2}$/.test(String(title).trim())
}

function estimateTextHeight(text = '', extra = 0) {
  const str = cleanReportText(text)
  if (!str) return extra + 14
  const lines = str
    .split(/\n/)
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 92)), 0)
  return 10 + lines * 18.5 + extra
}

function estimatePhotosHeight(photos = []) {
  const count = Math.min(Array.isArray(photos) ? photos.length : 0, 4)
  if (count === 0) return 0
  if (count === 1) return 196
  if (count === 2) return 174
  return 348
}

function paginateMomentumGroups(momentumGroups = []) {
  const FIRST_PAGE_MAX_H = 815
  const PAGE_MAX_H = 900
  const HEADER_H = 36
  const pages = []
  const sectionStartPages = {}
  let current = []
  let usedH = 0

  const currentLimit = () => (pages.length === 0 ? FIRST_PAGE_MAX_H : PAGE_MAX_H)

  const flush = () => {
    if (current.length > 0) {
      pages.push(current)
      current = []
      usedH = 0
    }
  }

  const buildItemUnits = (groupKey, item, idx) => {
    const keyBase = `${groupKey}-${item.id || idx}`
    const textContent =
      item.type === 'PUBLICATION'
        ? publicationCitation(item) || item.description || item.title
        : item.type === 'PATENT'
        ? buildPatentStatement(item) || item.description || item.title
        : isAutoReportTitle(item.title)
        ? item.description || item.title
        : `${item.title || ''} ${item.description || ''}`

    const textH = estimateTextHeight(textContent, item.coordinatorRemarks ? 22 : 0)
    const hasPhotos =
      item.type !== 'PUBLICATION' && item.type !== 'PATENT' && Array.isArray(item.photos) && item.photos.length > 0
    const photosH = hasPhotos ? estimatePhotosHeight(item.photos) : 0
    const afterText =
      item.type !== 'PUBLICATION' && item.type !== 'PATENT' && item.descriptionAfter
        ? cleanReportText(item.descriptionAfter)
        : ''
    const afterH = afterText ? estimateTextHeight(afterText, 4) : 0
    const certH = item.certificateUrl ? 22 : 0

    const blocks = [{ kind: 'text', key: `${keyBase}-text`, item, h: textH }]
    if (hasPhotos) blocks.push({ kind: 'photos', key: `${keyBase}-photos`, photos: item.photos, h: photosH })
    if (afterText) blocks.push({ kind: 'after', key: `${keyBase}-after`, text: afterText, h: afterH })
    if (item.certificateUrl) blocks.push({ kind: 'cert', key: `${keyBase}-cert`, url: item.certificateUrl, h: certH })

    return { blocks, totalH: textH + photosH + afterH + certH }
  }

  momentumGroups.forEach((group) => {
    const itemUnits = group.items.map((item, idx) => buildItemUnits(group.key, item, idx))
    const firstUnit = itemUnits[0]
    const firstNeeded = HEADER_H + (firstUnit ? Math.min(firstUnit.totalH, currentLimit() - 10) : 40)

    if (usedH > 0 && usedH + firstNeeded > currentLimit()) {
      flush()
    }

    sectionStartPages[group.key] = pages.length + 1
    current.push({ kind: 'header', key: `hdr-${group.key}`, title: group.title })
    usedH += HEADER_H

    itemUnits.forEach((unit) => {
      // Keep an item's text + photos together on the same page whenever it fits cleanly
      if (usedH > 0 && unit.totalH <= currentLimit() && usedH + unit.totalH > currentLimit()) {
        flush()
      }

      if (usedH + unit.totalH <= currentLimit()) {
        unit.blocks.forEach((b) => current.push(b))
        usedH += unit.totalH
      } else {
        unit.blocks.forEach((b) => {
          if (usedH > 0 && usedH + b.h > currentLimit()) {
            flush()
          }
          current.push(b)
          usedH += b.h
        })
      }
    })
  })

  flush()
  return { pages, sectionStartPages }
}

const EDITORIAL_STUDENTS = [
  'Ms. Vishishta Shenoy, 1BY22AI123',
  'Ms. Varsha B, 1BY23CS260',
  'Ms. Arpitha Pandit, 1BY23CV010',
  'Mr. Harsh Kumar, 1BY23CB021',
  'Mr. K Sujith, 1BY23EC053',
  'Mr. Nithin Shetty L, 1BY24EE402',
  'Ms. Jiya Kulkarni, 1BY23ET023',
  'Ms. Kalpitha Naik, 1BY23IS259',
  'Ms. Bhoomika K B, 1BY22ME008',
  'Ms. Krishna Priya R, 1BY24BA037',
  'Mr. Yogin N C, 1BY23MC110',
]

function BmsitBrandWordmark({ compact = false }) {
  return (
    <div className="font-sans leading-tight">
      <h1 className={`font-extrabold tracking-tight ${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`}>
        <span className="text-[#C81E1E] block text-xl sm:text-2xl leading-none">BMS</span>{' '}
        <span className="text-[#1B3B82] text-sm sm:text-base font-extrabold tracking-wide uppercase">
          INSTITUTE OF TECHNOLOGY AND MANAGEMENT
        </span>
      </h1>
    </div>
  )
}

function CoverTechGraphic() {
  return (
    <svg
      viewBox="0 0 800 540"
      className="w-full h-full block"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bmsCoverSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="45%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0F2A6B" />
        </linearGradient>
        <radialGradient id="bmsCoreGlow" cx="68%" cy="46%" r="48%">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.95" />
          <stop offset="30%" stopColor="#60A5FA" stopOpacity="0.6" />
          <stop offset="70%" stopColor="#1E40AF" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0F2A6B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bmsPanelTint" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      <rect width="800" height="540" fill="url(#bmsCoverSky)" />
      <rect width="800" height="540" fill="url(#bmsCoreGlow)" />

      {/* Concentric engineering HUD rings */}
      <g transform="translate(545 245)" fill="none" stroke="#93C5FD">
        <circle r="190" strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="12 8" />
        <circle r="158" strokeOpacity="0.35" strokeWidth="6" strokeDasharray="48 16 14 10" />
        <circle r="126" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="85 20" />
        <circle r="92" strokeOpacity="0.7" strokeWidth="12" strokeDasharray="28 14" />
        <circle r="54" stroke="#E0F2FE" strokeOpacity="0.9" strokeWidth="4" />
        <circle r="24" fill="#FFFFFF" fillOpacity="0.88" stroke="none" />
      </g>

      {/* Upper precision gear silhouette */}
      <g transform="translate(465 95)" fill="none" stroke="#BAE6FD" strokeOpacity="0.38">
        <circle r="48" strokeWidth="8" strokeDasharray="16 9" />
        <circle r="30" strokeWidth="2" />
      </g>

      {/* Left diagonal diamond mosaic panels matching the official cover geometry */}
      <g>
        <polygon points="0,35 160,125 60,260 0,210" fill="url(#bmsPanelTint)" stroke="#BAE6FD" strokeWidth="2" strokeOpacity="0.75" />
        <polygon points="190,150 325,250 225,385 90,285" fill="url(#bmsPanelTint)" stroke="#E0F2FE" strokeWidth="2" strokeOpacity="0.8" />
        <polygon points="0,245 140,340 45,470 0,435" fill="url(#bmsPanelTint)" stroke="#93C5FD" strokeWidth="2" strokeOpacity="0.7" />
        <polygon points="155,370 280,465 180,540 60,540" fill="#F8FAFC" fillOpacity="0.88" stroke="#60A5FA" strokeWidth="2" />

        {/* Subtle geometric icons inside diamonds */}
        <g transform="translate(52 138)" stroke="#E0F2FE" strokeWidth="2.5" fill="none" opacity="0.85">
          <rect x="-24" y="-18" width="48" height="32" rx="10" />
          <circle cx="-9" cy="-2" r="4" fill="#E0F2FE" />
          <circle cx="9" cy="-2" r="4" fill="#E0F2FE" />
          <line x1="0" y1="-18" x2="0" y2="-30" />
          <circle cx="0" cy="-33" r="3" fill="#E0F2FE" />
        </g>
        <g transform="translate(208 268)" stroke="#BAE6FD" strokeWidth="2.2" fill="none" opacity="0.88">
          <circle r="34" strokeDasharray="10 6" />
          <circle r="20" strokeWidth="3" />
          <circle cx="0" cy="0" r="7" fill="#E0F2FE" />
        </g>
        <g transform="translate(175 478)" stroke="#1E3A8A" strokeWidth="2" fill="none" opacity="0.7">
          <line x1="-45" y1="15" x2="45" y2="-25" />
          <line x1="-35" y1="30" x2="55" y2="-10" />
          <circle cx="5" cy="5" r="18" strokeDasharray="5 4" />
        </g>
      </g>

      {/* Lower-right chevrons from the official cover */}
      <g fill="#FFFFFF" fillOpacity="0.45" transform="translate(500 458)">
        {[0, 26, 52, 78, 104].map((x) => (
          <polygon key={x} points={`${x + 18},0 ${x},14 ${x + 18},28 ${x + 30},28 ${x + 12},14 ${x + 30},0`} />
        ))}
        {[0, 26, 52, 78, 104].map((x) => (
          <polygon key={`b-${x}`} points={`${x + 18},34 ${x},48 ${x + 18},62 ${x + 30},62 ${x + 12},48 ${x + 30},34`} />
        ))}
      </g>
    </svg>
  )
}

function StaticWebsiteQrSvg() {
  // High-contrast 15x15 deterministic matrix with standard QR finder corners for bmsit.ac.in
  const rows = [
    '111110101011111',
    '100010010010001',
    '101010111010101',
    '100010101010001',
    '111110100011111',
    '000000110100000',
    '101101101011011',
    '010010011100100',
    '110101101010110',
    '000000101101001',
    '111110110010110',
    '100010011011001',
    '101010101101101',
    '100010110010011',
    '111110101011011',
  ]
  return (
    <svg viewBox="0 0 15 15" className="w-16 h-16 bg-white p-1 border border-white/80" aria-label="bmsit.ac.in QR code">
      <rect width="15" height="15" fill="#FFFFFF" />
      {rows.map((row, y) =>
        row.split('').map((cell, x) =>
          cell === '1' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#111827" /> : null
        )
      )}
    </svg>
  )
}

export default function FormattedBmsitReportDocument({
  title = 'BMSIT&M Monthly Newsletter Report',
  subtitle = '',
  items = [],
  volume,
  issue,
  monthYear,
  settings: settingsProp = null,
  enableReader = false,
  defaultFullscreen = false,
  onClose = null,
  readerActions = null,
}) {
  const [liveSettings, setLiveSettings] = useState(settingsProp)
  const [readerMode, setReaderMode] = useState('all') // 'single' | 'all'
  const [activePageIdx, setActivePageIdx] = useState(0)
  const [zoomMode, setZoomMode] = useState('fit') // 'fit' | 'custom'
  const [customZoom, setCustomZoom] = useState(100)
  const [fitScale, setFitScale] = useState(1)
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 })
  const [isFullscreen, setIsFullscreen] = useState(Boolean(defaultFullscreen))
  const viewportRef = useRef(null)
  const scaleInnerRef = useRef(null)

  useEffect(() => {
    if (settingsProp) {
      setLiveSettings(settingsProp)
      return undefined
    }
    let cancelled = false
    async function loadSettings() {
      try {
        const res = await settingsService.get()
        if (!cancelled && res?.data) setLiveSettings(res.data)
      } catch {
        /* fallback to official defaults */
      }
    }
    loadSettings()
    const onSettingsUpdated = (e) => {
      if (e?.detail) setLiveSettings(e.detail)
      else loadSettings()
    }
    window.addEventListener('cnms:settings-updated', onSettingsUpdated)
    return () => {
      cancelled = true
      window.removeEventListener('cnms:settings-updated', onSettingsUpdated)
    }
  }, [settingsProp])

  const effectiveSettings = settingsProp || liveSettings || {}
  const resolvedVolume = volume ?? effectiveSettings.currentVolume ?? 12
  const rawIssue = issue ?? effectiveSettings.currentIssue ?? 2
  const resolvedIssue = String(rawIssue).padStart(2, '0')
  const resolvedMonthYear =
    monthYear ||
    (effectiveSettings.monthYear && String(effectiveSettings.monthYear).trim()) ||
    new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const coverAccent = effectiveSettings.coverAccent || 'royal-blue'
  const ribbonBgClass =
    coverAccent === 'emerald'
      ? 'bg-[#065F46]'
      : coverAccent === 'navy-gold'
      ? 'bg-gradient-to-r from-[#1B2340] to-[#8F6317]'
      : 'bg-[#1F3A8A]'
  const showEditorialPage = effectiveSettings.showEditorialPage !== false
  const showBackCover = effectiveSettings.showBackCover !== false
  const coverMode = effectiveSettings.coverMode || 'default'
  const coverImageUrl = effectiveSettings.coverImageUrl || ''
  const backCoverMode = effectiveSettings.backCoverMode || 'default'
  const backCoverImageUrl = effectiveSettings.backCoverImageUrl || ''
  const visionText =
    effectiveSettings.vision ||
    'To emerge as one of the finest technical institutions of higher learning, to develop engineering professionals who are technically competent, ethical and environment friendly for betterment of the society.'
  const missionText =
    effectiveSettings.mission ||
    'Accomplish stimulating learning environment through high quality academic instruction, innovation and industry-institute interface.'
  const principalName = effectiveSettings.principalName || 'Dr. Sanjay H A'
  const principalTitle = effectiveSettings.principalTitle || 'Principal, BMSIT&M'
  const contactPhone = effectiveSettings.phone || '080 - 2952 1171 / 6873 0444'
  const contactWebsite = effectiveSettings.website || 'https://bmsit.ac.in/'
  const contactEmail = effectiveSettings.email || 'principal@bmsit.in'
  const contactAddress =
    effectiveSettings.address || 'Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru - 560119'
  const socialLinks = effectiveSettings.socialLinks || {}
  const customBoard =
    Array.isArray(effectiveSettings.editorialBoard) && effectiveSettings.editorialBoard.length > 0
      ? effectiveSettings.editorialBoard
      : null

  const momentumGroups = useMemo(() => groupActivitiesByMomentum(items), [items])
  const { pages: activityPages, sectionStartPages } = useMemo(
    () => paginateMomentumGroups(momentumGroups),
    [momentumGroups]
  )

  const readerPages = useMemo(() => {
    const list = [{ key: 'cover', id: 'bmsit-page-cover', label: 'Cover Page', shortLabel: 'Cover' }]
    if (showEditorialPage) {
      list.push({
        key: 'editorial',
        id: 'bmsit-page-editorial',
        label: 'Editorial & Contents',
        shortLabel: 'Editorial',
      })
    }
    const totalContentPages = Math.max(1, activityPages.length)
    for (let i = 1; i <= totalContentPages; i += 1) {
      list.push({
        key: `content-${i}`,
        id: `bmsit-page-content-${i}`,
        label: `Activities — Page ${i}`,
        shortLabel: `Page ${i}`,
        contentPageNo: i,
      })
    }
    if (showBackCover) {
      list.push({
        key: 'backcover',
        id: 'bmsit-page-backcover',
        label: 'Back Cover',
        shortLabel: 'Back Cover',
      })
    }
    return list
  }, [showEditorialPage, showBackCover, activityPages.length])

  useEffect(() => {
    if (activePageIdx >= readerPages.length) {
      setActivePageIdx(Math.max(0, readerPages.length - 1))
    }
  }, [activePageIdx, readerPages.length])

  const activeReaderPage = readerPages[activePageIdx] || readerPages[0]

  const goToPageKey = (key) => {
    const idx = readerPages.findIndex((p) => p.key === key)
    if (idx === -1) return
    setActivePageIdx(idx)
    if (readerMode === 'all') {
      const el = document.getElementById(readerPages[idx].id)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const stepPage = (delta) => {
    setActivePageIdx((prev) => {
      const next = Math.min(Math.max(0, prev + delta), readerPages.length - 1)
      return next
    })
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const pageVisibility = (key) =>
    enableReader && readerMode === 'single' && activeReaderPage?.key !== key ? 'hidden print:block' : ''

  useEffect(() => {
    if (!enableReader || !isFullscreen || typeof document === 'undefined') return undefined
    document.body.classList.add('bmsit-portal-open')
    return () => {
      document.body.classList.remove('bmsit-portal-open')
    }
  }, [enableReader, isFullscreen])

  useEffect(() => {
    if (!enableReader) return undefined
    const vp = viewportRef.current
    const inner = scaleInnerRef.current
    if (!vp || !inner) return undefined

    const measure = () => {
      const natW = inner.offsetWidth || 0
      const natH = inner.offsetHeight || 0
      const availW = Math.max(240, vp.clientWidth - 40)
      const availH = Math.max(240, vp.clientHeight - (readerMode === 'single' ? 96 : 36))
      if (natW > 0 && natH > 0) {
        setNaturalSize((prev) => (prev.w === natW && prev.h === natH ? prev : { w: natW, h: natH }))
        const scale =
          readerMode === 'single'
            ? Math.min(availW / natW, availH / natH, 1)
            : Math.min(availW / natW, 1)
        setFitScale(Math.max(0.35, Number(scale.toFixed(3))))
      }
    }

    measure()
    const raf = window.requestAnimationFrame(measure)
    let ro
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure)
      ro.observe(vp)
      ro.observe(inner)
    }
    window.addEventListener('resize', measure)
    return () => {
      window.cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [enableReader, readerMode, activePageIdx, isFullscreen, items.length, showEditorialPage, showBackCover])

  useEffect(() => {
    if (!enableReader || !isFullscreen || typeof document === 'undefined') return undefined
    document.body.classList.add('bmsit-portal-open')
    return () => {
      document.body.classList.remove('bmsit-portal-open')
    }
  }, [enableReader, isFullscreen])

  useEffect(() => {
    if (!enableReader) return undefined
    const onKeyDown = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowLeft') stepPage(-1)
      else if (e.key === 'ArrowRight') stepPage(1)
      else if (e.key === 'Escape') {
        if (onClose) onClose()
        else if (isFullscreen) setIsFullscreen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableReader, isFullscreen, readerPages.length])

  const appliedScale = enableReader ? (zoomMode === 'fit' ? fitScale : customZoom / 100) : 1
  const displayZoomPct = Math.round(appliedScale * 100)
  const useScaledBox = enableReader && naturalSize.w > 0 && naturalSize.h > 0

  const adjustZoom = (delta) => {
    const basePct = zoomMode === 'fit' ? Math.round(fitScale * 100 / 10) * 10 : customZoom
    const nextPct = Math.min(130, Math.max(45, basePct + delta))
    setZoomMode('custom')
    setCustomZoom(nextPct)
  }

  const documentPages = (
    <div
      ref={scaleInnerRef}
      style={
        useScaledBox
          ? {
              width: naturalSize.w,
              transform: `scale(${appliedScale})`,
              transformOrigin: 'top left',
            }
          : undefined
      }
      className={`${
        enableReader ? 'w-[794px]' : 'mx-auto w-full max-w-[210mm]'
      } space-y-6 font-serif print:!w-full print:!transform-none print:p-0 print:space-y-0 print:bg-white text-[#111827]`}
    >
      {/* =========================================================================
          PAGE 1: OFFICIAL COVER PAGE
          ========================================================================= */}
      <section
        id="bmsit-page-cover"
        className={`w-[794px] h-[1122px] flex flex-col bg-white border border-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.14)] overflow-hidden print:!w-[210mm] print:!h-[297mm] print:border-none print:shadow-none print:break-after-page ${pageVisibility('cover')}`}
      >
        {coverMode === 'full-page' && coverImageUrl ? (
          <img
            src={photoSrc(coverImageUrl)}
            alt="Custom Newsletter Front Cover"
            className="w-full h-full object-cover block"
          />
        ) : (
          <>
            {/* Top Diagonal Cream Wedge + Campus Gate Banner + Brand Header */}
            <div className="relative bg-white overflow-hidden shrink-0">
              <div className="grid grid-cols-12 items-stretch">
                {/* Left warm cream angled corner with crest (matching official cover) */}
                <div
                  className="col-span-4 bg-[#EBE5CE] flex items-center justify-center p-6 relative"
                  style={{ clipPath: 'polygon(0 0, 82% 0, 100% 42%, 58% 100%, 0 100%)' }}
                >
                  <img
                    src={BMS_LOGO_DATA_URL || collegeLogo}
                    alt="BMS Crest"
                    className="w-28 h-28 object-contain"
                  />
                </div>

                {/* Right top campus gate strip + institute title */}
                <div className="col-span-8 flex flex-col justify-between">
                  <div className="h-[134px] w-full overflow-hidden bg-[#EBE5CE]">
                    <img
                      src={BMS_CAMPUS_PHOTO_DATA_URL}
                      alt="BMSIT&M Campus Gate"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="px-5 py-3.5 bg-white">
                    <BmsitBrandWordmark />
                    <p className="font-sans text-[11px] font-semibold text-[#111827] mt-1">
                      An Autonomous Institute Under VTU, Accredited by NBA and NAAC
                    </p>
                    <p className="font-sans text-[11px] text-[#374151]">
                      Yelahanka, Bengaluru-560119.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width Royal Blue Volume / Issue Bar */}
            <div className={`${ribbonBgClass} shrink-0 text-white font-sans font-bold text-sm px-7 py-2.5 flex items-center justify-between gap-2`}>
              <span>Volume - {resolvedVolume}, &nbsp;&nbsp; Issue &ndash; {resolvedIssue}</span>
              <span>Monthly Newsletter / {resolvedMonthYear}</span>
            </div>

            {/* Full-Bleed Lower Engineering Cover Artwork */}
            <div className="relative flex-1 min-h-0 w-full overflow-hidden">
              {coverMode === 'custom-hero' && coverImageUrl ? (
                <img
                  src={photoSrc(coverImageUrl)}
                  alt="Custom Cover Hero"
                  className="w-full h-full object-cover block"
                />
              ) : (
                <CoverTechGraphic />
              )}
            </div>
          </>
        )}
      </section>

      {/* =========================================================================
          PAGE 2: EDITORIAL, VISION/MISSION, CONTACT, CONTENTS & EDITORIAL BOARD
          ========================================================================= */}
      {showEditorialPage && (
      <section
        id="bmsit-page-editorial"
        className={`w-[794px] h-[1122px] flex flex-col justify-between bg-white border border-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.14)] px-6 py-5 overflow-hidden print:!w-[210mm] print:!h-[297mm] print:border-none print:shadow-none print:break-after-page print:break-before-page ${pageVisibility('editorial')}`}
      >
        {/* Top Institutional & Founders Row */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-gray-300 shrink-0">
          <div className="flex items-center gap-3 pt-1">
            <img
              src={BMS_LOGO_DATA_URL || collegeLogo}
              alt="BMS Crest"
              className="w-14 h-14 object-contain shrink-0"
            />
            <BmsitBrandWordmark compact />
          </div>

          <div className="flex items-start gap-5 shrink-0">
            <div className="text-center w-32">
              <img
                src={FOUNDER_1_DATA_URL}
                alt="Late Sri B. M. Sreenivasaiah"
                className="w-14 h-16 object-cover border border-gray-300 mx-auto block"
              />
              <p className="font-sans text-[7.5px] font-bold text-[#1B3B82] mt-1 leading-tight">
                Dharmaprakasha Rajakarya Prasakta
              </p>
              <p className="font-sans text-[8px] font-bold text-[#C81E1E] leading-tight">
                LATE SRI. B. M. SREENIVASAIAH
              </p>
              <p className="font-sans text-[7.5px] text-gray-700 leading-tight">
                Founder, BMS College of Engineering
              </p>
            </div>
            <div className="text-center w-28">
              <img
                src={FOUNDER_2_DATA_URL}
                alt="Late Sri B. S. Narayan"
                className="w-14 h-16 object-cover border border-gray-300 mx-auto block"
              />
              <p className="font-sans text-[8px] font-bold text-[#C81E1E] mt-2 leading-tight">
                LATE SRI. B. S. NARAYAN
              </p>
              <p className="font-sans text-[7.5px] text-gray-700 leading-tight">
                Founder, BMS Educational Trust
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Editorial Body (fits cleanly on 1 single page) */}
        <div className="grid grid-cols-[37%_1fr] gap-4 mt-3 flex-1 min-h-0">
          {/* Left Grey Sidebar: Vision/Mission + Contact + Principal */}
          <div className="bg-[#E8EAED] rounded-sm p-3 flex flex-col justify-between gap-2.5 overflow-hidden">
            <div className="bg-[#F5D2A8] rounded-xl p-3 space-y-2">
              <div>
                <h3 className="font-serif font-bold text-[11.5px] text-[#111827]">Vision</h3>
                <p className="font-serif text-[10px] leading-[1.35] text-[#1F2937] mt-0.5">
                  {visionText}
                </p>
              </div>
              <div>
                <h3 className="font-serif font-bold text-[11.5px] text-[#111827]">Mission</h3>
                <p className="font-serif text-[10px] leading-[1.35] text-[#1F2937] mt-0.5">
                  {missionText}
                </p>
              </div>
            </div>

            <div className="font-sans text-[9.5px] text-[#111827] space-y-1 px-1 leading-tight">
              <div>
                <p className="font-bold">PHONE:</p>
                <p>{contactPhone}</p>
              </div>
              <div>
                <p className="font-bold">WEBSITE:</p>
                <p className="underline break-all">{contactWebsite}</p>
              </div>
              <div>
                <p className="font-bold">EMAIL:</p>
                <p>{contactEmail}</p>
              </div>
              <div>
                <p className="font-bold">TWITTER LINK:</p>
                <p className="underline break-all">{socialLinks.twitter || 'https://twitter.com/bmsitm1'}</p>
              </div>
              <div>
                <p className="font-bold">FACEBOOK LINK:</p>
                <p className="underline break-all">{socialLinks.facebook || 'https://www.facebook.com/bmsit'}</p>
              </div>
              <div>
                <p className="font-bold">LINKEDIN LINK:</p>
                <p className="underline break-all">
                  {socialLinks.linkedin || 'https://www.linkedin.com/school/bms-institute-of-technology-and-management/'}
                </p>
              </div>
              <div>
                <p className="font-bold">YOUTUBE:</p>
                <p className="underline break-all">
                  {socialLinks.youtube || 'https://www.youtube.com/channel/UCZLUwjJYZZvXvfPketkZZMQ'}
                </p>
              </div>
            </div>

            <div className="text-center pt-1">
              <img
                src={PRINCIPAL_DATA_URL}
                alt={principalName}
                className="w-16 h-20 object-cover border border-gray-500 mx-auto block"
              />
              <p className="font-sans text-[10px] font-semibold text-[#111827] mt-1">
                Presented by:
              </p>
              <p className="font-sans text-[11px] font-bold text-[#C81E1E] leading-tight">{principalName}</p>
              <p className="font-sans text-[10px] text-[#374151] leading-tight">{principalTitle}</p>
            </div>
          </div>

          {/* Right Column: Contents Table + Editorial Board */}
          <div className="flex flex-col justify-between gap-3 min-h-0">
            <div>
              <table className="w-full border-collapse border border-gray-800 text-[11px] font-serif">
                <thead>
                  <tr className="bg-white">
                    <th className="border border-gray-800 py-1 px-2.5 text-center font-bold text-xs text-[#111827]">
                      Contents
                    </th>
                    <th className="border border-gray-800 py-1 px-2.5 text-center font-bold text-xs text-[#111827] w-20">
                      Page no.
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {momentumGroups.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="border border-gray-800 py-3 px-2.5 text-center text-gray-500">
                        No approved activities included yet.
                      </td>
                    </tr>
                  ) : (
                    momentumGroups.map((g) => (
                      <tr
                        key={g.key}
                        onClick={enableReader ? () => goToPageKey(`content-${sectionStartPages[g.key] || 1}`) : undefined}
                        className={enableReader ? 'hover:bg-[#FFFBF2] cursor-pointer transition-colors' : ''}
                      >
                        <td className="border border-gray-800 py-1 px-2.5 italic text-[#111827] leading-snug">
                          {g.title}
                        </td>
                        <td className="border border-gray-800 py-1 px-2.5 text-center font-sans text-[#111827]">
                          {sectionStartPages[g.key] || 1}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="bg-[#7EC28D]/45 p-2.5 rounded-sm shrink-0">
              <div className="bg-[#C4D3DF] px-3 py-2.5 text-center font-sans">
                <h4 className="text-[11px] font-bold text-[#111827] underline tracking-wide uppercase mb-1">
                  EDITORIAL BOARD
                </h4>
                {customBoard ? (
                  <div className="space-y-0.5 text-[9.5px] font-semibold leading-tight">
                    {customBoard.map((member, idx) => (
                      <p key={`${member.name}-${idx}`} className={idx % 2 === 0 ? 'text-[#1B3B82]' : 'text-[#C81E1E]'}>
                        {member.name}{member.role ? `, ${member.role}` : ''}
                      </p>
                    ))}
                  </div>
                ) : (
                  <>
                    <p className="text-[10px] font-bold text-[#1B3B82] leading-tight">
                      Dr. Ambika R, Dean (Students&apos; Welfare)
                    </p>
                    <p className="text-[10px] font-bold text-[#C81E1E] leading-tight">
                      Dr. Surekha R Gondkar, Assoc. Prof., Dept. of ECE
                    </p>
                    <p className="text-[10px] font-bold text-[#1B3B82] mb-1 leading-tight">
                      Dr. Shanthi D L, Assoc. Prof., Dept. of CSE
                    </p>
                    <div className="space-y-0.5 text-[9.5px] font-semibold leading-tight">
                      {EDITORIAL_STUDENTS.map((s, idx) => (
                        <p key={s} className={idx % 2 === 0 ? 'text-[#C81E1E]' : 'text-[#1B3B82]'}>
                          {s}
                        </p>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* =========================================================================
          PAGES 3+: DOUBLE-BORDERED ACTIVITY PAGES (matching official PDF layout)
          ========================================================================= */}
      {activityPages.length === 0 ? (
        <section
          id="bmsit-page-content-1"
          className={`w-[794px] h-[1122px] flex flex-col bg-white border border-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.14)] p-[11mm] overflow-hidden print:!w-[210mm] print:!h-[297mm] print:p-[11mm] print:border-none print:shadow-none print:break-before-page ${pageVisibility('content-1')}`}
        >
          <div className="border border-[#111827] p-[3px] flex-1 flex flex-col min-h-0">
            <div className="border-[2.5px] border-[#111827] p-5 flex-1 flex flex-col justify-between min-h-0">
              <div>
                <div className="flex items-center gap-3 pb-2 border-b border-gray-300">
                  <img src={BMS_LOGO_DATA_URL || collegeLogo} alt="BMS Crest" className="w-12 h-12 object-contain" />
                  <BmsitBrandWordmark compact />
                </div>
                <div className="bg-[#E5E7EB] text-center py-0.5 text-[11px] font-serif font-semibold text-[#111827] mt-1">
                  Avalahalli, Doddaballapur Main Road, Bengaluru – 560119
                </div>
                <div className="py-16 text-center font-sans text-sm text-gray-500">
                  No approved activities are currently included in this report preview.
                </div>
              </div>
              <div className="text-right font-sans text-xs text-[#111827] pt-2">1</div>
            </div>
          </div>
        </section>
      ) : (
        activityPages.map((pageBlocks, pageIdx) => {
          const contentPageNo = pageIdx + 1
          return (
            <section
              key={contentPageNo}
              id={`bmsit-page-content-${contentPageNo}`}
              className={`w-[794px] h-[1122px] flex flex-col bg-white border border-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.14)] p-[11mm] overflow-hidden print:!w-[210mm] print:!h-[297mm] print:p-[11mm] print:border-none print:shadow-none print:break-after-page ${pageVisibility(`content-${contentPageNo}`)}`}
            >
              <div className="border border-[#111827] p-[3px] flex-1 flex flex-col min-h-0">
                <div className="border-[2.5px] border-[#111827] px-5 py-4 flex-1 flex flex-col justify-between min-h-0">
                  <div className="min-h-0">
                    {/* Content Page 1 header only (per official Jan 2026 newsletter PDF) */}
                    {contentPageNo === 1 && (
                      <div className="mb-2.5">
                        <div className="flex items-center gap-3.5 pb-1.5">
                          <img
                            src={BMS_LOGO_DATA_URL || collegeLogo}
                            alt="BMS Crest"
                            className="w-12 h-12 object-contain shrink-0"
                          />
                          <BmsitBrandWordmark compact />
                        </div>
                        <div className="bg-[#E5E7EB] border-y border-gray-300 text-center py-0.5 text-[11px] font-serif font-bold text-[#111827]">
                          Avalahalli, Doddaballapur Main Road, Bengaluru – 560119
                        </div>
                      </div>
                    )}

                    {/* Sequential flowing activity blocks */}
                    <div className="space-y-2.5">
                      {pageBlocks.map((block) => {
                        if (block.kind === 'header') {
                          return (
                            <div
                              key={block.key || block.title}
                              className="bg-[#F7D7BE] text-[#111827] font-serif font-bold text-[12.5px] px-2.5 py-1"
                            >
                              {block.title}
                            </div>
                          )
                        }

                        if (block.kind === 'text') {
                          const item = block.item
                          const cleanedDesc = cleanReportText(item.description)
                          const cleanedTitle = cleanReportText(item.title)
                          const hideAutoTitle =
                            isAutoReportTitle(item.title) && Boolean(cleanedDesc)
                          return (
                            <div key={block.key} className="text-[12px] leading-[1.52] text-[#111827]">
                              <div className="flex items-start gap-2.5">
                                <span className="font-bold text-[#111827] text-sm leading-snug select-none">&bull;</span>
                                <div className="flex-1 space-y-1 text-justify">
                                  {item.type === 'PUBLICATION' ? (
                                    <p>{cleanReportText(publicationCitation(item)) || cleanedDesc || cleanedTitle}</p>
                                  ) : item.type === 'PATENT' ? (
                                    <p>{cleanReportText(buildPatentStatement(item)) || cleanedDesc || cleanedTitle}</p>
                                  ) : hideAutoTitle ? (
                                    <p className="whitespace-pre-line">{cleanedDesc}</p>
                                  ) : (
                                    <p className="whitespace-pre-line">
                                      {cleanedTitle && <strong>{cleanedTitle}</strong>}
                                      {item.date ? ` on ${new Date(item.date).toLocaleDateString()}` : ''}
                                      {cleanedDesc ? `${cleanedTitle ? '. ' : ''}${cleanedDesc}` : ''}
                                    </p>
                                  )}

                                  {item.coordinatorRemarks && (
                                    <div className="text-[10.5px] font-semibold text-[#8F6317] bg-[#FBF3E7] px-2 py-0.5 rounded font-sans inline-block text-left">
                                      Coordinator Note: {cleanReportText(item.coordinatorRemarks)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        }

                        if (block.kind === 'photos') {
                          const photos = block.photos.slice(0, 4)
                          const isSingle = photos.length === 1
                          return (
                            <div
                              key={block.key}
                              className={
                                isSingle
                                  ? 'my-1.5 mx-auto max-w-[58%] font-sans'
                                  : 'my-1.5 pl-5 grid grid-cols-2 gap-2.5 font-sans'
                              }
                            >
                              {photos.map((photo, pIdx) => {
                                const src = photoSrc(photo.url || photo)
                                return (
                                  <div key={pIdx} className="border border-[#1F2937] bg-white overflow-hidden">
                                    <img
                                      src={src}
                                      alt={photo.caption || `Photograph ${pIdx + 1}`}
                                      className={`w-full object-cover ${isSingle ? 'h-[178px]' : 'h-[158px]'}`}
                                    />
                                    {photo.caption && (
                                      <div className="px-2 py-1 text-[10px] text-gray-700 bg-[#FAF8F5] border-t border-gray-300 text-center italic">
                                        {photo.caption}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )
                        }

                        if (block.kind === 'after') {
                          return (
                            <div
                              key={block.key}
                              className="pl-5 text-[12px] leading-[1.52] text-[#111827] text-justify whitespace-pre-line"
                            >
                              {cleanReportText(block.text)}
                            </div>
                          )
                        }

                        if (block.kind === 'cert') {
                          return (
                            <div key={block.key} className="pl-5 print:hidden">
                              <a
                                href={block.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F6317] hover:underline font-sans"
                              >
                                <Eye size={11} /> View Certificate / Attached Paper
                              </a>
                            </div>
                          )
                        }

                        return null
                      })}
                    </div>
                  </div>

                  {/* Clean page number matching official PDF */}
                  <div className="pt-2 text-right font-sans text-[11px] font-medium text-[#111827] shrink-0">
                    {contentPageNo}
                  </div>
                </div>
              </div>
            </section>
          )
        })
      )}

      {/* =========================================================================
          LAST PAGE: OFFICIAL BACK COVER PAGE
          ========================================================================= */}
      {showBackCover && (
      <section
        id="bmsit-page-backcover"
        className={`w-[794px] h-[1122px] flex flex-col justify-between bg-white border border-gray-300 shadow-[0_10px_30px_rgba(15,23,42,0.14)] overflow-hidden print:!w-[210mm] print:!h-[297mm] print:border-none print:shadow-none print:break-before-page ${pageVisibility('backcover')}`}
      >
        {backCoverMode === 'full-page' && backCoverImageUrl ? (
          <img
            src={photoSrc(backCoverImageUrl)}
            alt="Custom Newsletter Back Cover"
            className="w-full h-full object-cover block"
          />
        ) : (
          <>
            {/* Top cream-corner brand header */}
            <div className="bg-[#EBE5CE] px-7 py-5 flex items-center justify-end gap-5 shrink-0">
              <div className="text-right">
                <BmsitBrandWordmark compact />
              </div>
              <div className="w-16 h-16 bg-white p-1 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={BMS_LOGO_DATA_URL || collegeLogo}
                  alt="BMS Crest"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            {/* Full-bleed aerial or custom campus photograph */}
            <div className="flex-1 min-h-0 w-full overflow-hidden">
              <img
                src={
                  backCoverMode === 'custom-photo' && backCoverImageUrl
                    ? photoSrc(backCoverImageUrl)
                    : BACKCOVER_PHOTO_DATA_URL
                }
                alt="BMSIT&M Campus View"
                className="w-full h-full object-cover block"
              />
            </div>

            {/* Bottom Green Contact & QR Band */}
            <div className="bg-[#74BA94] px-7 py-5 shrink-0 flex items-center justify-between gap-4 font-sans text-[#111827]">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={BMS_LOGO_DATA_URL || collegeLogo}
                  alt="BMS Crest"
                  className="w-16 h-16 object-contain shrink-0"
                />
                <div className="text-xs leading-relaxed">
                  <div className="font-extrabold">
                    <span className="text-[#C81E1E] text-base block leading-none">BMS</span>
                    <span className="text-[#1B3B82] text-xs uppercase">INSTITUTE OF TECHNOLOGY AND MANAGEMENT</span>
                  </div>
                  <p className="text-[11px] font-medium mt-1">
                    {contactAddress}. Ph: {contactPhone}
                  </p>
                  <p className="text-[11px] font-semibold">
                    email : {contactEmail} |{' '}
                    <a href={contactWebsite.startsWith('http') ? contactWebsite : `https://${contactWebsite}`} target="_blank" rel="noreferrer" className="underline">
                      {contactWebsite.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </a>
                  </p>
                  <p className="text-[10.5px] font-semibold mt-0.5">
                    @bmsit_m &nbsp;&bull;&nbsp; bmsit_m &nbsp;&bull;&nbsp; BMS Institute of Technology
                  </p>
                </div>
              </div>

              <a
                href={contactWebsite.startsWith('http') ? contactWebsite : `https://${contactWebsite}`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 bg-white p-2 rounded-xs shadow-sm flex flex-col items-center"
                title="Visit bmsit.ac.in"
              >
                <StaticWebsiteQrSvg />
              </a>
            </div>
          </>
        )}
      </section>
      )}
    </div>
  )

  if (!enableReader) {
    return documentPages
  }

  const readerShell = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#0F172A]/85 backdrop-blur-xs p-2 sm:p-4 flex flex-col print:static print:p-0 print:bg-white'
          : ''
      }
    >
    <div
      className={`rounded-xl border border-[#CBD5E1] overflow-hidden shadow-sm bg-[#DDE3EC] print:border-none print:shadow-none print:bg-white ${
        isFullscreen ? 'flex-1 flex flex-col min-h-0' : ''
      }`}
    >
      {/* Top Magazine / PDF Reader Toolbar (sits cleanly above viewport, never overlaps pages) */}
      <div className="bg-[#1B2340] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen size={15} className="text-[#E0B563] shrink-0" />
          <div className="text-xs font-medium truncate">
            <span className="font-semibold text-[#FBEBC9]">Vol. {resolvedVolume}, Issue {resolvedIssue}</span>
            <span className="text-white/60 mx-1.5">·</span>
            <span className="text-white/85">{resolvedMonthYear}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Single Page vs Scroll All */}
          <div className="flex items-center bg-white/10 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setReaderMode('single')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                readerMode === 'single' ? 'bg-white text-[#1B2340]' : 'text-white/80 hover:text-white'
              }`}
            >
              <FileText size={12} /> Page View
            </button>
            <button
              type="button"
              onClick={() => setReaderMode('all')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                readerMode === 'all' ? 'bg-white text-[#1B2340]' : 'text-white/80 hover:text-white'
              }`}
            >
              <Columns size={12} /> All Pages
            </button>
          </div>

          {/* Fit & Zoom Controls */}
          <div className="flex items-center bg-white/10 rounded-lg p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                zoomMode === 'fit' ? 'bg-[#C9962C] text-[#1B2340]' : 'text-white/85 hover:text-white'
              }`}
              title="Fit whole page in view"
            >
              Fit
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              disabled={displayZoomPct <= 45}
              onClick={() => adjustZoom(-10)}
              className="p-1 text-white/80 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut size={13} />
            </button>
            <span className="text-[11px] font-semibold w-10 text-center">{displayZoomPct}%</span>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={displayZoomPct >= 130}
              onClick={() => adjustZoom(10)}
              className="p-1 text-white/80 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn size={13} />
            </button>
          </div>

          {/* Page Stepper */}
          <div className="flex items-center bg-white/10 rounded-lg p-0.5 gap-1">
            <button
              type="button"
              disabled={activePageIdx === 0}
              onClick={() => stepPage(-1)}
              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-semibold text-white/90 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft size={13} /> Prev
            </button>
            <span className="text-[11px] font-semibold px-2 text-[#FBEBC9]">
              {activePageIdx + 1} / {readerPages.length}
            </span>
            <button
              type="button"
              disabled={activePageIdx >= readerPages.length - 1}
              onClick={() => stepPage(1)}
              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-semibold text-white/90 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              Next <ChevronRight size={13} />
            </button>
          </div>

          {readerActions}

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              title="Close Preview (Esc)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <X size={13} /> Close
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Expand Fullscreen Preview'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              <span className="hidden md:inline">{isFullscreen ? 'Exit' : 'Expand'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Reader Split: Left Contents Outline + Framed Paper Canvas */}
      <div className={`flex flex-col lg:flex-row print:block ${isFullscreen ? 'flex-1 min-h-0' : 'h-[calc(100vh-215px)] min-h-[540px]'}`}>
        {/* Left Outline Sidebar */}
        <aside className="lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#CBD5E1] p-3 lg:h-full lg:overflow-y-auto print:hidden">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
            <p className="hidden lg:block text-[10px] uppercase tracking-[0.14em] font-bold text-[#667085] px-2 pt-1 pb-1.5">
              Newsletter Pages
            </p>
            <button
              type="button"
              onClick={() => goToPageKey('cover')}
              className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                activeReaderPage?.key === 'cover'
                  ? 'bg-[#1B2340] text-white'
                  : 'text-[#344054] hover:bg-[#F5F6F8]'
              }`}
            >
              <span>Cover Page</span>
              <span className="text-[10px] opacity-75">Cover</span>
            </button>

            {showEditorialPage && (
              <button
                type="button"
                onClick={() => goToPageKey('editorial')}
                className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                  activeReaderPage?.key === 'editorial'
                    ? 'bg-[#1B2340] text-white'
                    : 'text-[#344054] hover:bg-[#F5F6F8]'
                }`}
              >
                <span>Editorial &amp; Contents</span>
                <span className="text-[10px] opacity-75">Intro</span>
              </button>
            )}

            {momentumGroups.length > 0 && (
              <p className="hidden lg:block text-[10px] uppercase tracking-[0.14em] font-bold text-[#8F6317] px-2 pt-3 pb-1">
                Sections ({momentumGroups.length})
              </p>
            )}

            {momentumGroups.map((g) => {
              const targetPageNo = sectionStartPages[g.key] || 1
              const targetKey = `content-${targetPageNo}`
              const isCurrent = activeReaderPage?.key === targetKey
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => goToPageKey(targetKey)}
                  className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#FBF3E7] text-[#9A4B13] font-semibold border border-[#F4DBA3]'
                      : 'text-[#475467] hover:bg-[#F5F6F8]'
                  }`}
                >
                  <span className="truncate">{g.title}</span>
                  <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/5">
                    p.{targetPageNo}
                  </span>
                </button>
              )
            })}

            {showBackCover && (
              <button
                type="button"
                onClick={() => goToPageKey('backcover')}
                className={`shrink-0 lg:w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer lg:mt-2 ${
                  activeReaderPage?.key === 'backcover'
                    ? 'bg-[#1B2340] text-white'
                    : 'text-[#344054] hover:bg-[#F5F6F8]'
                }`}
              >
                <span>Back Cover</span>
                <span className="text-[10px] opacity-75">End</span>
              </button>
            )}
          </div>
        </aside>

        {/* Scrollable Paper Viewport */}
        <div
          ref={viewportRef}
          className="flex-1 overflow-auto h-full p-4 flex flex-col items-center justify-between gap-3 print:p-0 print:overflow-visible print:block"
        >
          <div
            style={
              useScaledBox
                ? {
                    width: Math.round(naturalSize.w * appliedScale),
                    height: Math.round(naturalSize.h * appliedScale),
                  }
                : undefined
            }
            className="mx-auto shrink-0 print:!w-full print:!h-auto"
          >
            {documentPages}
          </div>

          {/* Clean Bottom Page Flipper in Single Page View */}
          {readerMode === 'single' && (
            <div className="mx-auto w-full max-w-[794px] shrink-0 flex items-center justify-between bg-white border border-[#CBD5E1] rounded-lg px-4 py-2 shadow-sm print:hidden">
              <button
                type="button"
                disabled={activePageIdx === 0}
                onClick={() => stepPage(-1)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#D0D5DD] text-xs font-semibold text-[#1B2340] hover:bg-[#F5F6F8] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-xs font-medium text-[#475467]">
                <strong className="text-[#1B2340]">{activeReaderPage?.label}</strong> · {activePageIdx + 1} of{' '}
                {readerPages.length}
              </span>
              <button
                type="button"
                disabled={activePageIdx >= readerPages.length - 1}
                onClick={() => stepPage(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#1B2340] text-white text-xs font-semibold hover:bg-[#29345A] disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  )

  return isFullscreen && typeof document !== 'undefined'
    ? createPortal(readerShell, document.body)
    : readerShell
}
