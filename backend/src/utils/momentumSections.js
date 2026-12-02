const MOMENTUM_SECTIONS = [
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
    key: 'OTHER',
    title: 'Other Activities & Certifications',
    matches: (it) => it.type === 'NPTEL' || it.category === 'OTHER' || it.category === 'NPTEL',
  },
];

function cleanReportText(raw = '') {
  const normalized = String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\uF000-\uF0FF\u25A0-\u25FF]/g, ' ')
    .replace(/\u00A0/g, ' ');

  const lines = normalized.split('\n').map((line) =>
    line.replace(/^\s*[•●◦▪▫□➢➣➤■❖\-*]+\s*/g, '').trim()
  );

  const paragraphs = [];
  let current = '';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\d{1,2}$/.test(line)) continue;
    if (!line) {
      if (current) {
        paragraphs.push(current);
        current = '';
      }
      continue;
    }
    current = current ? `${current} ${line}` : line;
  }
  if (current) paragraphs.push(current);

  return paragraphs.join('\n').replace(/[ \t]{2,}/g, ' ').trim();
}

function itemFingerprint(item) {
  const raw = `${item?.title || ''} ${item?.description || ''} ${item?.journalOrConference || ''}`;
  return cleanReportText(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 180);
}

function groupCuratedItems(curatedItems = []) {
  const grouped = {};
  MOMENTUM_SECTIONS.forEach((sec) => {
    grouped[sec.key] = { key: sec.key, title: sec.title, items: [], _seen: new Map() };
  });

  (curatedItems || []).forEach((item) => {
    let matchedKey = null;
    for (const sec of MOMENTUM_SECTIONS) {
      if (sec.matches(item)) {
        matchedKey = sec.key;
        break;
      }
    }
    if (!matchedKey) matchedKey = 'OTHER';

    const bucket = grouped[matchedKey];
    const fp = itemFingerprint(item);
    if (fp.length >= 25 && bucket._seen.has(fp)) {
      const existing = bucket._seen.get(fp);
      const incomingPhotos = Array.isArray(item.photos) ? item.photos : [];
      if (incomingPhotos.length > 0) {
        const merged = [...(Array.isArray(existing.photos) ? existing.photos : [])];
        incomingPhotos.forEach((p) => {
          const pUrl = p?.url || p;
          if (pUrl && !merged.some((m) => (m?.url || m) === pUrl)) merged.push(p);
        });
        existing.photos = merged;
      }
      if (!existing.coordinatorRemarks && item.coordinatorRemarks) {
        existing.coordinatorRemarks = item.coordinatorRemarks;
      }
      return;
    }

    const cloned = { ...item };
    if (fp.length >= 25) bucket._seen.set(fp, cloned);
    bucket.items.push(cloned);
  });

  return MOMENTUM_SECTIONS.map((sec) => ({
    key: grouped[sec.key].key,
    title: grouped[sec.key].title,
    items: grouped[sec.key].items,
  })).filter((sec) => sec.items.length > 0);
}

module.exports = { MOMENTUM_SECTIONS, groupCuratedItems, cleanReportText };
