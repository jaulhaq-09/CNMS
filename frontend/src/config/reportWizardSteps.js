// Ordered steps for the Monthly Progress Report wizard — one step per
// report section, in the exact order the MPR document lists them.
//
// type: 'simple'      → description + up to 3 photos, or mark NIL
//       'publication'  → full PublicationForm (authors, indexing, DOI...)
//       'patent'       → full patent fields (inventors, grant status...)

export const REPORT_WIZARD_STEPS = [
  { category: 'MOU', label: 'Memorandum of Understanding', type: 'simple' },
  { category: 'STUDENT_ACHIEVEMENT', label: 'Students Achievements', type: 'simple' },
  { category: 'PROFESSIONAL_ACTIVITY', label: 'Professional Activities', type: 'simple' },
  { category: 'WORKSHOP_ORGANIZED', label: 'Student Workshops / Events Conducted / Organised', type: 'simple' },
  { category: 'INDUSTRIAL_VISIT', label: 'Industrial Visit', type: 'simple' },
  { category: 'FACULTY_AWARD', label: 'Faculty Awards', type: 'simple' },
  { category: 'RESOURCE_PERSON', label: 'Faculty as a Resource Person', type: 'simple' },
  { category: 'FDP_ORGANIZED', label: 'FDP Organized', type: 'simple' },
  { category: 'COLLABORATIVE_RESEARCH', label: 'Collaborative Research', type: 'simple' },
  { category: 'PUBLICATION', label: 'International Journal / Conference / Book Chapter / Book Publications', type: 'publication' },
  { category: 'PATENT', label: 'Patent Published / Granted', type: 'patent' },
  { category: 'BICEP_ACTIVITY', label: 'BICEP Activities', type: 'simple' },
  { category: 'ALUMNI_INTERACTION', label: 'Alumni Interaction', type: 'simple' },
  { category: 'CLUB_ACTIVITY', label: 'Club Activities', type: 'simple' },
  { category: 'NSS', label: 'NSS Events', type: 'simple' },
  { category: 'NCC', label: 'NCC Activities', type: 'simple' },
  { category: 'SPORTS', label: 'Sports Events', type: 'simple' },
  { category: 'PLACEMENT_ACTIVITY', label: 'Placement Activities', type: 'simple' },
  { category: 'HEC_EVENT', label: 'HEC Events', type: 'simple' },
]

const STEP_ORDER = new Map(REPORT_WIZARD_STEPS.map((s, idx) => [s.category, idx]))

export function wizardOrderOf(item = {}) {
  if (item.itemType === 'publication') return STEP_ORDER.get('PUBLICATION') ?? 99
  if (item.itemType === 'patent') return STEP_ORDER.get('PATENT') ?? 99
  if (item.itemType === 'achievement') return STEP_ORDER.get('FACULTY_AWARD') ?? 99
  const cat = item.activityCategory
  if (cat && STEP_ORDER.has(cat)) return STEP_ORDER.get(cat)
  if (cat === 'SPORTS_NCC') return STEP_ORDER.get('SPORTS') ?? 99
  if (cat === 'EVENTS_CONDUCTED') return STEP_ORDER.get('WORKSHOP_ORGANIZED') ?? 99
  return 99
}

export function compareSubmissionOrder(a, b) {
  const stepDiff = wizardOrderOf(a) - wizardOrderOf(b)
  if (stepDiff !== 0) return stepDiff
  return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
}

const EXTRA_TOPIC_LABELS = {
  SPORTS_NCC: 'Sports and NCC Events',
  EVENTS_CONDUCTED: 'Events Conducted',
  OTHER: 'Other Activities',
}

export function topicOfSubmission(item = {}) {
  if (item.itemType === 'publication') {
    const step = REPORT_WIZARD_STEPS.find((s) => s.category === 'PUBLICATION')
    return { key: 'PUBLICATION', label: step?.label || 'Publications', order: wizardOrderOf(item) }
  }
  if (item.itemType === 'patent') {
    const step = REPORT_WIZARD_STEPS.find((s) => s.category === 'PATENT')
    return { key: 'PATENT', label: step?.label || 'Patent Published / Granted', order: wizardOrderOf(item) }
  }
  if (item.itemType === 'achievement') {
    return { key: 'FACULTY_AWARD', label: 'Faculty Awards & Achievements', order: wizardOrderOf(item) }
  }
  const cat = item.activityCategory || 'OTHER'
  const step = REPORT_WIZARD_STEPS.find((s) => s.category === cat)
  return {
    key: cat,
    label: step?.label || EXTRA_TOPIC_LABELS[cat] || item.eventType || 'Other Activities',
    order: wizardOrderOf(item),
  }
}

export function groupSubmissionsByTopic(items = []) {
  const sorted = [...items].sort(compareSubmissionOrder)
  const map = new Map()
  sorted.forEach((item) => {
    const topic = topicOfSubmission(item)
    if (!map.has(topic.key)) {
      map.set(topic.key, { key: topic.key, label: topic.label, order: topic.order, items: [] })
    }
    map.get(topic.key).items.push(item)
  })
  return [...map.values()].sort((a, b) => a.order - b.order)
}