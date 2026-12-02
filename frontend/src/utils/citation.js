export const PUBLICATION_TYPES = [
  { value: 'JOURNAL', label: 'Journal', hint: 'Paper in a journal' },
  { value: 'CONFERENCE', label: 'Conference', hint: 'Paper in proceedings' },
  { value: 'BOOK_CHAPTER', label: 'Book chapter', hint: 'Chapter in a book' },
  { value: 'BOOK', label: 'Book', hint: 'A complete book' },
]

export const TYPE_LABELS = Object.fromEntries(PUBLICATION_TYPES.map((t) => [t.value, t.label]))

export const VENUE_LABELS = {
  JOURNAL: 'Journal name',
  CONFERENCE: 'Conference name',
  BOOK_CHAPTER: 'Book title',
}

const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.']
const DOI_RE = /10\.\d{4,9}\/\S+/

export function doiLooksValid(value) {
  return DOI_RE.test(String(value || ''))
}

// "https://doi.org/10.1109/X.1" or "10.1109/X.1" -> "10.1109/X.1"
export function bareDoi(value) {
  const match = String(value || '').match(DOI_RE)
  return match ? match[0].replace(/[.,;]+$/, '') : ''
}

// Always stored as a full link so it is clickable on the detail page.
export function normalizeDoi(value) {
  const doi = bareDoi(value)
  return doi ? `https://doi.org/${doi}` : ''
}

// IEEE style: "A", "A and B", "A, B, and C"
export function formatAuthors(authors = []) {
  const list = authors.map((a) => String(a).trim()).filter(Boolean)
  if (list.length <= 1) return list[0] || ''
  if (list.length === 2) return `${list[0]} and ${list[1]}`
  return `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`
}

export function formatCollegeDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatPatentDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date).replaceAll('/', '.')
}

const clean = (parts) => parts.map((p) => String(p ?? '').trim()).filter(Boolean)

const pagesText = (pages) => {
  const text = String(pages || '').trim()
  return text ? `pp. ${text.replace(/\s*-\s*/g, '–')}` : ''
}

function conferenceDates(start, end) {
  if (!start) return ''
  const first = new Date(start)
  const last = end ? new Date(end) : first
  if (Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return ''

  const sameMonth =
    first.getUTCMonth() === last.getUTCMonth() && first.getUTCFullYear() === last.getUTCFullYear()
  if (sameMonth) {
    const month = MONTHS[first.getUTCMonth()].replace('.', '')
    const day = String(first.getUTCDate()).padStart(2, '0')
    const endDay = end ? `–${String(last.getUTCDate()).padStart(2, '0')}` : ''
    return `${month} ${day}${endDay}, ${first.getUTCFullYear()}`
  }

  return [formatCollegeDate(start), end ? formatCollegeDate(end) : ''].filter(Boolean).join(' – ')
}

function indexingText(indexing, quartile) {
  const values = Array.isArray(indexing) ? indexing.map((value) => String(value).trim()).filter(Boolean) : []
  if (values.includes('Not Indexed')) return 'Not Indexed'
  if (!values.length) return ''
  return `Indexed in ${values.join(', ')}${quartile ? `, ${quartile}` : ''}`
}

// Formats publication metadata in the reference style used by the college MPR.
export function buildCitation(p = {}) {
  const title = String(p.title || '').trim()
  const authors = formatAuthors(p.authors)
  if (!title || !authors) return ''

  const doi = bareDoi(p.doi)
  const doiText = doi ? `DOI: ${doi}` : ''
  const year = p.publicationYear || (p.publicationDate ? new Date(p.publicationDate).getUTCFullYear() : '')
  const indexedText = indexingText(p.indexing, p.indexingQuartile)
  const indexed = indexedText === 'Not Indexed' ? indexedText : indexedText ? `(${indexedText})` : ''
  const titlePrefix = `${authors}. \u201c${title},\u201d`

  if (p.publicationType === 'BOOK') {
    const details = clean([
      p.edition ? `${String(p.edition).trim()} edition` : '',
      p.publisher ? `Publisher: ${p.publisher}` : '',
      year ? String(year) : '',
      p.isbn ? `ISBN: ${String(p.isbn).trim()}` : '',
      doiText,
    ])
    return `${titlePrefix} ${details.join(', ')}.`
  }

  let details
  if (p.publicationType === 'CONFERENCE') {
    const conferenceYear = year ? `${year} ` : ''
    const conferenceDetails = clean([
      p.venueName ? `in ${conferenceYear}${p.venueName}` : '',
      p.conferenceVenue,
      conferenceDates(p.conferenceStartDate, p.conferenceEndDate),
      pagesText(p.pages),
    ]).join(', ')
    const publicationDetails = clean([
      p.publisher,
      year,
      doiText,
      indexed,
    ]).join(', ')
    return `${titlePrefix} ${conferenceDetails}${publicationDetails ? `. ${publicationDetails}` : ''}.`
  } else if (p.publicationType === 'BOOK_CHAPTER') {
    details = [
      p.venueName ? `in ${p.venueName}` : '',
      p.editors ? `edited by ${String(p.editors).trim()}` : '',
      p.publisher ? `Publisher: ${p.publisher}` : '',
      year,
      pagesText(p.pages),
      p.isbn ? `ISBN: ${String(p.isbn).trim()}` : '',
      doiText,
    ]
  } else {
    // JOURNAL
    details = [
      p.venueName ? `Published in ${p.venueName}` : '',
      p.volume
        ? `(Volume: ${String(p.volume).trim()}${p.issue ? `, Issue: ${String(p.issue).trim()}` : ''})`
        : p.issue
        ? `Issue: ${String(p.issue).trim()}`
        : '',
      p.pages ? `Page(s): ${String(p.pages).trim().replace(/\s*-\s*/g, '–')}` : '',
      formatCollegeDate(p.publicationDate) || year,
      p.issn ? `Electronic ISSN: ${String(p.issn).trim()}` : '',
      doiText,
      p.publisher ? `Publisher: ${p.publisher}` : '',
      indexed,
    ]
  }

  const body = clean(details).join(', ')
  return body ? `${titlePrefix} ${body}.` : `${authors}. \u201c${title}.\u201d`
}

export function buildPatentStatement(p = {}) {
  const title = String(p.title || '').trim()
  if (!title) return ''

  const inventors = Array.isArray(p.inventors) ? p.inventors.map((name) => String(name).trim()).filter(Boolean) : []
  const leadName = inventors.length ? inventors.join(', ') : String(p.facultyName || 'Faculty Member').trim()
  const department = String(p.departmentName || p.department?.name || p.department || '').trim()
  const subject = clean([
    leadName,
    p.designation,
    department && !/^department\s+of\s/i.test(department) ? `Department of ${department}` : department,
  ]).join(', ')
  const status = p.grantStatus || p.patentStatus || 'APPLIED'
  const authority = String(p.grantingAuthority || '').trim()
  const authorityArticle =
    authority && !/^the\s/i.test(authority) && /^intellectual property office\b/i.test(authority) ? 'the ' : ''

  let action
  let authorityText
  let date
  if (status === 'GRANTED') {
    action = 'has been granted a patent titled'
    authorityText = authority ? ` by ${authorityArticle}${authority}` : ''
    date = p.grantDate || p.filingDate
  } else if (status === 'PUBLISHED') {
    action = 'has had a patent titled'
    authorityText = authority ? ` published by ${authorityArticle}${authority}` : ' published'
    date = p.publishedDate || p.publicationDate
  } else {
    action = 'has filed a patent application titled'
    authorityText = authority ? ` with ${authorityArticle}${authority}` : ''
    date = p.filingDate
  }

  const dateText = date ? ` on ${formatPatentDate(date)}` : ''
  const number = p.patentNumber ? ` (Patent No. ${String(p.patentNumber).trim()})` : ''
  const subjectText = subject ? `${subject}, ` : ''

  return `${subjectText}${action} \u201c${title}\u201d${authorityText}${dateText}${number}.`
}
