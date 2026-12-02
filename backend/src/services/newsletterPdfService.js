const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Report = require('../models/Report');
const Event = require('../models/Event');
const Publication = require('../models/Publication');
const logger = require('../utils/logger');
const { groupCuratedItems, cleanReportText } = require('../utils/momentumSections');
const {
  BMS_LOGO_DATA_URL,
  BMS_CAMPUS_PHOTO_DATA_URL,
  FOUNDER_1_DATA_URL,
  FOUNDER_2_DATA_URL,
  PRINCIPAL_DATA_URL,
  BACKCOVER_PHOTO_DATA_URL,
} = require('../assets/publicationAssets');

const UPLOADS_ROOT = path.resolve(__dirname, '..', '..', 'uploads');
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

const ACCENT_COLORS = {
  'royal-blue': '#12399F',
  'navy-gold': '#1B2340',
  emerald: '#065F46',
};

function isSupportedPdfImageBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return false;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  return isJpeg || isPng;
}

function resolveImageBuffer(src) {
  if (!src || typeof src !== 'string') return null;

  try {
    if (src.startsWith('data:image/')) {
      const commaIdx = src.indexOf(',');
      if (commaIdx === -1) return null;
      const buf = Buffer.from(src.slice(commaIdx + 1), 'base64');
      return isSupportedPdfImageBuffer(buf) ? buf : null;
    }

    let relPath = src.trim();
    if (/^https?:\/\//i.test(relPath)) {
      try {
        const parsed = new URL(relPath);
        relPath = parsed.pathname;
      } catch {
        return null;
      }
    }

    if (relPath.startsWith('/uploads/')) {
      const candidate = path.resolve(UPLOADS_ROOT, relPath.replace(/^\/uploads\//, ''));
      if (!candidate.startsWith(UPLOADS_ROOT)) return null;
      if (fs.existsSync(candidate)) {
        const buf = fs.readFileSync(candidate);
        return isSupportedPdfImageBuffer(buf) ? buf : null;
      }
    }
  } catch (err) {
    logger.warn(`Skipping PDF image (${err.message})`);
  }
  return null;
}

function safeDrawImage(doc, srcOrBuffer, x, y, opts) {
  const buf = Buffer.isBuffer(srcOrBuffer)
    ? isSupportedPdfImageBuffer(srcOrBuffer)
      ? srcOrBuffer
      : null
    : resolveImageBuffer(srcOrBuffer);
  if (!buf) return false;
  try {
    doc.image(buf, x, y, opts);
    return true;
  } catch {
    return false;
  }
}

function formatMonthYear(newsletter, settings) {
  if (settings?.monthYear && String(settings.monthYear).trim()) {
    return String(settings.monthYear).trim();
  }
  const refDate =
    newsletter?.periodEndDate || newsletter?.periodStartDate || newsletter?.createdAt || new Date();
  const parsed = new Date(refDate);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  return parsed.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function parseVolumeIssue(newsletter, settings) {
  const name = String(newsletter?.name || '');
  const volMatch = name.match(/Volume\s+(\d+)/i);
  const issMatch = name.match(/Issue\s+(\d+)/i);
  const volume = volMatch ? Number(volMatch[1]) : settings?.currentVolume || 1;
  const rawIssue = issMatch ? Number(issMatch[1]) : settings?.currentIssue ?? 1;
  return {
    volume,
    issue: String(rawIssue).padStart(2, '0'),
  };
}

function isAutoReportTitle(title = '') {
  return /\s-\s\d{4}-\d{2}-\d{2}$/.test(String(title).trim());
}

function buildEntryText(item) {
  if (item.type === 'PUBLICATION' || item.category === 'PUBLICATION') {
    const authors = Array.isArray(item.authors)
      ? item.authors.join(', ')
      : item.facultyName || 'Faculty Member';
    const doi = item.doi && item.doi !== 'N/A' ? ` DOI: ${item.doi}.` : '';
    const indexing =
      Array.isArray(item.indexing) && item.indexing.length > 0
        ? ` [${item.indexing.join(', ')}]`
        : '';
    return {
      lead: cleanReportText(authors),
      body: cleanReportText(
        `"${item.title || 'Untitled Publication'}" ${item.journalOrConference || item.description || ''}${doi}${indexing}`
      ),
      note: cleanReportText(item.coordinatorRemarks || ''),
    };
  }

  if (item.type === 'PATENT' || item.category === 'PATENT') {
    const inventors =
      Array.isArray(item.inventors) && item.inventors.length > 0
        ? item.inventors.join(', ')
        : item.facultyName || 'Inventor';
    const statusText = item.grantStatus === 'GRANTED' || item.grantDate ? 'granted for' : 'published for';
    const dateText = item.grantDate
      ? ` on ${new Date(item.grantDate).toLocaleDateString()}`
      : item.filingDate
        ? ` (Filed: ${new Date(item.filingDate).toLocaleDateString()})`
        : '';
    return {
      lead: cleanReportText(inventors),
      body: cleanReportText(
        `has been ${statusText} a patent titled "${item.title || 'Untitled Patent'}" ${item.description || ''}${dateText}.`
      ),
      note: cleanReportText(item.coordinatorRemarks || ''),
    };
  }

  const rawTitle = cleanReportText(item.title || '');
  const rawDesc = cleanReportText(item.description || '');
  const metaParts = [];
  if (item.date && !rawDesc.includes(String(new Date(item.date).getFullYear()))) {
    const d = new Date(item.date);
    if (!Number.isNaN(d.getTime())) metaParts.push(d.toLocaleDateString());
  }
  const meta = metaParts.length > 0 ? ` (${metaParts.join(' · ')})` : '';

  if (isAutoReportTitle(item.title) || !rawTitle) {
    return {
      lead: '',
      body: `${rawDesc}${meta}`.trim(),
      note: cleanReportText(item.coordinatorRemarks || ''),
    };
  }
  return {
    lead: `${rawTitle}:`,
    body: `${rawDesc}${meta}`.trim(),
    note: cleanReportText(item.coordinatorRemarks || ''),
  };
}

class NewsletterPdfService {
  static async loadCuratedItems(newsletter) {
    if (newsletter?.sourceReport) {
      const report = await Report.findById(newsletter.sourceReport).select('curatedItems').lean();
      if (Array.isArray(report?.curatedItems) && report.curatedItems.length > 0) {
        return report.curatedItems.filter((item) => item.included !== false);
      }
    }

    const items = [];
    const eventIds = (newsletter?.includedEvents || []).map((e) => e.eventId).filter(Boolean);
    const pubIds = (newsletter?.includedPublications || []).map((p) => p.publicationId).filter(Boolean);

    if (eventIds.length > 0) {
      const events = await Event.find({ _id: { $in: eventIds } })
        .populate('department', 'name')
        .sort({ eventDate: 1 })
        .lean();
      events.forEach((e) => {
        items.push({
          type: 'EVENT',
          category: e.activityCategory || 'EVENTS_CONDUCTED',
          title: e.eventName,
          description: e.description,
          descriptionAfter: e.descriptionAfter || '',
          date: e.eventDate,
          photos: e.photos || [],
          departmentName: e.department?.name || '',
        });
      });
    }

    if (pubIds.length > 0) {
      const pubs = await Publication.find({ _id: { $in: pubIds } })
        .populate('department', 'name')
        .sort({ createdAt: 1 })
        .lean();
      pubs.forEach((p) => {
        items.push({
          type: 'PUBLICATION',
          category: 'PUBLICATION',
          title: p.title,
          authors: p.authors,
          journalOrConference: p.journalOrConference,
          doi: p.doi,
          indexing: p.indexing,
          date: p.createdAt,
          departmentName: p.department?.name || '',
        });
      });
    }

    return items;
  }

  static drawCoverPage(doc, newsletter, settings, monthYear) {
    if (settings?.coverMode === 'full-page' && settings?.coverImageUrl) {
      if (
        safeDrawImage(doc, settings.coverImageUrl, 0, 0, {
          width: A4_WIDTH,
          height: A4_HEIGHT,
          cover: [A4_WIDTH, A4_HEIGHT],
        })
      ) {
        return;
      }
    }

    const { volume, issue } = parseVolumeIssue(newsletter, settings);
    const accent = ACCENT_COLORS[settings?.coverAccent] || ACCENT_COLORS['royal-blue'];
    const instituteName = String(
      settings?.instituteName || 'BMS Institute of Technology and Management'
    ).toUpperCase();

    doc.save();
    doc
      .moveTo(0, 0)
      .lineTo(155, 0)
      .lineTo(200, 92)
      .lineTo(118, 195)
      .lineTo(0, 195)
      .closePath()
      .fill('#EBE5CE');
    doc.restore();

    safeDrawImage(doc, BMS_LOGO_DATA_URL, 34, 42, { fit: [88, 88], align: 'center', valign: 'center' });
    safeDrawImage(
      doc,
      settings?.coverMode === 'custom-hero' && settings?.coverImageUrl
        ? settings.coverImageUrl
        : BMS_CAMPUS_PHOTO_DATA_URL,
      166,
      0,
      { width: A4_WIDTH - 166, height: 112, cover: [A4_WIDTH - 166, 112] }
    );

    doc
      .fillColor('#C02026')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('BMS', 202, 122, { width: 360 });
    doc
      .fillColor('#1B3B82')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(instituteName, 202, 149, { width: 370 });
    doc
      .fillColor('#111827')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('An Autonomous Institute Under VTU, Accredited by NBA and NAAC', 202, 168, {
        width: 370,
      });
    doc
      .fillColor('#374151')
      .font('Helvetica')
      .fontSize(8.5)
      .text('Yelahanka, Bengaluru-560119.', 202, 181, { width: 370 });

    const ribbonY = 205;
    doc.save();
    doc.rect(0, ribbonY, A4_WIDTH, 32).fill(accent);
    doc.restore();

    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(12.5)
      .text(`Volume - ${volume},   Issue – ${issue}`, 28, ribbonY + 9, { width: 250 });
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(12.5)
      .text(`Monthly Newsletter / ${monthYear}`, 270, ribbonY + 9, {
        width: 296,
        align: 'right',
      });

    const heroY = ribbonY + 32;
    const heroH = A4_HEIGHT - heroY;
    const heroPhoto =
      settings?.coverMode === 'custom-hero' && settings?.coverImageUrl
        ? settings.coverImageUrl
        : BMS_CAMPUS_PHOTO_DATA_URL;
    doc.save();
    doc.rect(0, heroY, A4_WIDTH, heroH).fill('#163A8A');
    doc.restore();
    safeDrawImage(doc, heroPhoto, 0, heroY, {
      width: A4_WIDTH,
      height: heroH,
      cover: [A4_WIDTH, heroH],
    });
    doc.save();
    doc.fillOpacity(0.68).rect(0, heroY, A4_WIDTH, heroH).fill('#0F2A6B');
    doc.fillOpacity(1);
    doc.restore();

    doc.save();
    doc.translate(405, heroY + 260);
    [155, 120, 86, 52].forEach((r, idx) => {
      doc
        .circle(0, 0, r)
        .lineWidth(idx % 2 === 0 ? 4 : 1.8)
        .strokeOpacity(0.45)
        .strokeColor('#93C5FD')
        .stroke();
    });
    doc.circle(0, 0, 22).fillOpacity(0.9).fill('#FFFFFF');
    doc.restore();
  }

  static drawEditorialAndTocPage(doc, settings, momentumGroups = []) {
    doc.addPage();
    doc.save();
    doc.rect(0, 0, A4_WIDTH, A4_HEIGHT).fill('#FFFFFF');
    doc.restore();

    safeDrawImage(doc, BMS_LOGO_DATA_URL, 26, 24, { fit: [48, 48] });
    doc.fillColor('#C02026').font('Helvetica-Bold').fontSize(17).text('BMS', 84, 28);
    doc
      .fillColor('#1B3B82')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('INSTITUTE OF TECHNOLOGY AND MANAGEMENT', 84, 49, { width: 250 });

    safeDrawImage(doc, FOUNDER_1_DATA_URL, 360, 22, { fit: [48, 56], align: 'center' });
    safeDrawImage(doc, FOUNDER_2_DATA_URL, 478, 22, { fit: [48, 56], align: 'center' });

    doc
      .fillColor('#1B3B82')
      .font('Helvetica-Bold')
      .fontSize(6.5)
      .text('Dharmaprakasha Rajakarya Prasakta', 332, 81, { width: 105, align: 'center' });
    doc
      .fillColor('#C02026')
      .font('Helvetica-Bold')
      .fontSize(6.8)
      .text('LATE SRI. B. M. SREENIVASAIAH', 332, 90, { width: 105, align: 'center' });
    doc
      .fillColor('#374151')
      .font('Helvetica')
      .fontSize(6.5)
      .text('Founder, BMS College of Engineering', 332, 100, { width: 105, align: 'center' });

    doc
      .fillColor('#C02026')
      .font('Helvetica-Bold')
      .fontSize(6.8)
      .text('LATE SRI. B. S. NARAYAN', 450, 84, { width: 105, align: 'center' });
    doc
      .fillColor('#374151')
      .font('Helvetica')
      .fontSize(6.5)
      .text('Founder, BMS Educational Trust', 450, 95, { width: 105, align: 'center' });

    const bodyTop = 122;
    const leftX = 22;
    const leftW = 205;
    const rightX = 242;
    const rightW = A4_WIDTH - rightX - 22;

    doc.save();
    doc.rect(leftX, bodyTop, leftW, A4_HEIGHT - bodyTop - 22).fill('#E8EAED');
    doc.restore();

    const vmPadX = leftX + 10;
    const vmW = leftW - 20;
    doc.save();
    doc.roundedRect(vmPadX, bodyTop + 10, vmW, 168, 10).fill('#F5D2A8');
    doc.restore();
    doc.fillColor('#111827').font('Times-Bold').fontSize(9.5).text('Vision', vmPadX + 10, bodyTop + 18);
    doc
      .fillColor('#1F2937')
      .font('Times-Roman')
      .fontSize(8.2)
      .text(
        settings?.vision ||
          'To emerge as one of the finest technical institutions of higher learning, to develop engineering professionals who are technically competent, ethical and environment friendly for betterment of the society.',
        vmPadX + 10,
        bodyTop + 31,
        { width: vmW - 20 }
      );
    doc.fillColor('#111827').font('Times-Bold').fontSize(9.5).text('Mission', vmPadX + 10, bodyTop + 106);
    doc
      .fillColor('#1F2937')
      .font('Times-Roman')
      .fontSize(8.2)
      .text(
        settings?.mission ||
          'Accomplish stimulating learning environment through high quality academic instruction, innovation and industry-institute interface.',
        vmPadX + 10,
        bodyTop + 119,
        { width: vmW - 20 }
      );

    const social = settings?.socialLinks || {};
    let cy = bodyTop + 192;
    const contactEntries = [
      ['PHONE:', settings?.phone || '080 - 2952 1171 / 6873 0444'],
      ['WEBSITE:', settings?.website || 'https://bmsit.ac.in/'],
      ['EMAIL:', settings?.email || 'principal@bmsit.in'],
      ['TWITTER LINK:', social.twitter || 'https://twitter.com/bmsitm1'],
      ['FACEBOOK LINK:', social.facebook || 'https://www.facebook.com/bmsit'],
      ['LINKEDIN LINK:', social.linkedin || 'https://www.linkedin.com/school/bms-institute-of-technology-and-management/'],
      ['YOUTUBE:', social.youtube || 'https://www.youtube.com/channel/UCZLUwjJYZZvXvfPketkZZMQ'],
    ];
    contactEntries.forEach(([lbl, val]) => {
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(7.5).text(lbl, vmPadX + 4, cy);
      cy += 10;
      const h = doc.font('Helvetica').fontSize(7.3).heightOfString(val, { width: vmW - 8 });
      doc.fillColor('#1F2937').text(val, vmPadX + 4, cy, { width: vmW - 8 });
      cy += h + 6;
    });

    const principalName = settings?.principalName || 'Dr. Sanjay H A';
    const principalTitle = settings?.principalTitle || 'Principal, BMSIT&M';
    safeDrawImage(doc, PRINCIPAL_DATA_URL, leftX + (leftW - 64) / 2, A4_HEIGHT - 165, {
      fit: [64, 78],
    });
    doc
      .fillColor('#111827')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('Presented by:', leftX + 10, A4_HEIGHT - 80, { width: leftW - 20, align: 'center' });
    doc
      .fillColor('#C02026')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(principalName, leftX + 10, A4_HEIGHT - 68, { width: leftW - 20, align: 'center' });
    doc
      .fillColor('#374151')
      .font('Helvetica')
      .fontSize(8)
      .text(principalTitle, leftX + 10, A4_HEIGHT - 55, { width: leftW - 20, align: 'center' });

    let tocY = bodyTop + 4;
    const countColW = 58;
    const titleColW = rightW - countColW;
    doc.save();
    doc.rect(rightX, tocY, rightW, 20).lineWidth(0.75).strokeColor('#1F2937').stroke();
    doc.moveTo(rightX + titleColW, tocY).lineTo(rightX + titleColW, tocY + 20).stroke();
    doc.restore();
    doc
      .fillColor('#111827')
      .font('Times-Bold')
      .fontSize(10)
      .text('Contents', rightX + 6, tocY + 5, { width: titleColW - 12, align: 'center' });
    doc.text('Entries', rightX + titleColW + 4, tocY + 5, { width: countColW - 8, align: 'center' });
    tocY += 20;

    momentumGroups.slice(0, 14).forEach((grp) => {
      doc.save();
      doc.rect(rightX, tocY, rightW, 20).lineWidth(0.5).strokeColor('#1F2937').stroke();
      doc.moveTo(rightX + titleColW, tocY).lineTo(rightX + titleColW, tocY + 20).stroke();
      doc.restore();
      doc.fillColor('#111827').font('Times-Italic').fontSize(9).text(grp.title, rightX + 8, tocY + 5, {
        width: titleColW - 14,
        lineBreak: false,
        ellipsis: true,
      });
      doc.font('Helvetica').fontSize(8.5).text(String(grp.items.length), rightX + titleColW + 4, tocY + 5, {
        width: countColW - 8,
        align: 'center',
      });
      tocY += 20;
    });

    const ebTop = Math.max(tocY + 20, A4_HEIGHT - 270);
    const ebH = A4_HEIGHT - ebTop - 22;
    doc.save();
    doc.rect(rightX, ebTop, rightW, ebH).fill('#C7E3CE');
    doc.rect(rightX + 10, ebTop + 10, rightW - 20, ebH - 20).fill('#C4D3DF');
    doc.restore();

    doc
      .fillColor('#111827')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('EDITORIAL BOARD', rightX + 18, ebTop + 20, {
        width: rightW - 36,
        align: 'center',
        underline: true,
      });

    const boardMembers =
      Array.isArray(settings?.editorialBoard) && settings.editorialBoard.length > 0
        ? settings.editorialBoard.map((m) => `${m.name}${m.role ? `, ${m.role}` : ''}`)
        : [
            "Dr. Ambika R, Dean (Students' Welfare)",
            'Dr. Surekha R Gondkar, Assoc. Prof., Dept. of ECE',
            'Dr. Shanthi D L, Assoc. Prof., Dept. of CSE',
            'Ms. Vishishta Shenoy, 1BY22AI123',
            'Ms. Varsha B, 1BY23CS260',
            'Ms. Arpitha Pandit, 1BY23CV010',
            'Mr. Harsh Kumar, 1BY23CB021',
            'Mr. K Sujith, 1BY23EC053',
            'Mr. Nithin Shetty L, 1BY24EE402',
            'Ms. Jiya Kulkarni, 1BY23ET023',
            'Ms. Kalpitha Naik, 1BY23IS259',
          ];

    let ebLineY = ebTop + 38;
    boardMembers.slice(0, 14).forEach((line, i) => {
      if (ebLineY > ebTop + ebH - 22) return;
      doc
        .fillColor(i % 2 === 0 ? '#1B3B82' : '#C02026')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text(line, rightX + 18, ebLineY, { width: rightW - 36, align: 'center' });
      ebLineY += 13;
    });
  }

  static drawSectionPageFrame(doc, settings, contentPageNo) {
    doc.addPage();
    doc.save();
    doc.rect(24, 24, A4_WIDTH - 48, A4_HEIGHT - 48).lineWidth(1.8).strokeColor('#111827').stroke();
    doc.rect(28, 28, A4_WIDTH - 56, A4_HEIGHT - 56).lineWidth(0.6).strokeColor('#111827').stroke();
    doc.restore();

    if (contentPageNo === 1) {
      safeDrawImage(doc, BMS_LOGO_DATA_URL, 38, 34, { fit: [34, 34] });
      doc.fillColor('#C02026').font('Helvetica-Bold').fontSize(14).text('BMS', 80, 35);
      doc
        .fillColor('#1B3B82')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(
          String(settings?.instituteName || 'INSTITUTE OF TECHNOLOGY AND MANAGEMENT').toUpperCase(),
          80,
          52,
          { width: 450 }
        );
      doc.save();
      doc.rect(34, 72, A4_WIDTH - 68, 16).fill('#E5E7EB');
      doc.restore();
      doc
        .fillColor('#111827')
        .font('Times-Bold')
        .fontSize(8.5)
        .text('Avalahalli, Doddaballapur Main Road, Bengaluru – 560119', 34, 75, {
          width: A4_WIDTH - 68,
          align: 'center',
        });
    }

    doc
      .fillColor('#111827')
      .font('Helvetica')
      .fontSize(9)
      .text(String(contentPageNo), 40, A4_HEIGHT - 46, { width: A4_WIDTH - 80, align: 'right' });
  }

  static drawActivityPages(doc, settings, momentumGroups) {
    if (!momentumGroups || momentumGroups.length === 0) {
      this.drawSectionPageFrame(doc, settings, 1);
      doc
        .fillColor('#667085')
        .font('Helvetica')
        .fontSize(11)
        .text('No activities reported for this period.', 40, 320, {
          width: A4_WIDTH - 80,
          align: 'center',
        });
      return;
    }

    let contentPageNo = 1;
    this.drawSectionPageFrame(doc, settings, contentPageNo);
    let y = 96;
    const maxY = A4_HEIGHT - 54;
    const contentW = A4_WIDTH - 80;

    const ensureSpace = (needed) => {
      if (y + needed > maxY) {
        contentPageNo += 1;
        this.drawSectionPageFrame(doc, settings, contentPageNo);
        y = 42;
      }
    };

    momentumGroups.forEach((group) => {
      ensureSpace(64);

      doc.save();
      doc.rect(40, y, contentW, 20).fill('#F7D7BE');
      doc.restore();
      doc
        .fillColor('#111827')
        .font('Times-Bold')
        .fontSize(10.5)
        .text(group.title, 48, y + 4, { width: contentW - 16 });
      y += 26;

      group.items.forEach((item) => {
        const entry = buildEntryText(item);
        const text = entry.lead ? `•  ${entry.lead} ${entry.body}` : `•  ${entry.body}`;
        doc.font('Times-Roman').fontSize(10);
        const textH = doc.heightOfString(text, { width: contentW - 8, lineGap: 2 });
        const noteH = entry.note
          ? doc
              .font('Helvetica')
              .fontSize(8)
              .heightOfString(`Coordinator Note: ${entry.note}`, { width: contentW - 24 }) + 10
          : 0;

        ensureSpace(Math.min(textH + noteH + 14, 180));

        doc
          .fillColor('#111827')
          .font('Times-Roman')
          .fontSize(10)
          .text(text, 42, y, { width: contentW - 8, lineGap: 2, align: 'justify' });
        y += textH + 5;

        if (entry.note) {
          doc.save();
          doc.roundedRect(50, y, contentW - 16, noteH - 4, 3).fill('#FBF3E7');
          doc.restore();
          doc
            .fillColor('#8F6317')
            .font('Helvetica-Bold')
            .fontSize(8)
            .text(`Coordinator Note: ${entry.note}`, 56, y + 3, { width: contentW - 28 });
          y += noteH;
        }

        if (item.type !== 'PUBLICATION' && item.type !== 'PATENT' && Array.isArray(item.photos)) {
          const validPhotos = item.photos
            .slice(0, 4)
            .map((p) => resolveImageBuffer(p?.url || p))
            .filter(Boolean);

          for (let i = 0; i < validPhotos.length; i += 2) {
            const imgH = 128;
            ensureSpace(imgH + 10);
            const rowCount = validPhotos[i + 1] ? 2 : 1;
            const slotW = rowCount === 2 ? (contentW - 24) / 2 : (contentW - 16) * 0.62;
            const startX = rowCount === 2 ? 48 : 48 + (contentW - 16 - slotW) / 2;

            doc.save();
            doc.rect(startX, y, slotW, imgH).lineWidth(0.75).strokeColor('#1F2937').stroke();
            doc.restore();
            safeDrawImage(doc, validPhotos[i], startX + 1.5, y + 1.5, {
              fit: [slotW - 3, imgH - 3],
              align: 'center',
              valign: 'center',
            });

            if (validPhotos[i + 1]) {
              const x2 = startX + slotW + 8;
              doc.save();
              doc.rect(x2, y, slotW, imgH).lineWidth(0.75).strokeColor('#1F2937').stroke();
              doc.restore();
              safeDrawImage(doc, validPhotos[i + 1], x2 + 1.5, y + 1.5, {
                fit: [slotW - 3, imgH - 3],
                align: 'center',
                valign: 'center',
              });
            }
            y += imgH + 8;
          }
        }

        const afterClean = cleanReportText(item.descriptionAfter || '');
        if (afterClean) {
          doc.font('Times-Roman').fontSize(9.5);
          const afterH = doc.heightOfString(afterClean, { width: contentW - 14, lineGap: 2 });
          ensureSpace(afterH + 6);
          doc.fillColor('#1F2937').text(afterClean, 48, y, { width: contentW - 14, lineGap: 2 });
          y += afterH + 6;
        }

        y += 5;
      });
    });
  }

  static async drawBackCoverPage(doc, settings) {
    doc.addPage();
    if (settings?.backCoverMode === 'full-page' && settings?.backCoverImageUrl) {
      if (
        safeDrawImage(doc, settings.backCoverImageUrl, 0, 0, {
          width: A4_WIDTH,
          height: A4_HEIGHT,
          cover: [A4_WIDTH, A4_HEIGHT],
        })
      ) {
        return;
      }
    }

    doc.save();
    doc.rect(0, 0, A4_WIDTH, A4_HEIGHT).fill('#FFFFFF');
    doc.rect(0, 0, A4_WIDTH, 118).fill('#EBE5CE');
    doc.restore();

    doc
      .fillColor('#C02026')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text('BMS', 220, 34, { width: 265, align: 'right' });
    doc
      .fillColor('#1B3B82')
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(String(settings?.instituteName || 'INSTITUTE OF TECHNOLOGY AND MANAGEMENT').toUpperCase(), 210, 56, {
        width: 275,
        align: 'right',
      });
    safeDrawImage(doc, BMS_LOGO_DATA_URL, A4_WIDTH - 92, 24, { fit: [64, 64] });

    const campusBack =
      settings?.backCoverMode === 'custom-photo' && settings?.backCoverImageUrl
        ? settings.backCoverImageUrl
        : BACKCOVER_PHOTO_DATA_URL;
    const footerH = 148;
    const campusH = A4_HEIGHT - 118 - footerH;
    safeDrawImage(doc, campusBack, 0, 118, {
      width: A4_WIDTH,
      height: campusH,
      cover: [A4_WIDTH, campusH],
    });

    const footY = A4_HEIGHT - footerH;
    doc.save();
    doc.rect(0, footY, A4_WIDTH, footerH).fill('#74BA94');
    doc.restore();

    safeDrawImage(doc, BMS_LOGO_DATA_URL, 36, footY + 34, { fit: [66, 66] });

    const website = settings?.website || 'https://bmsit.ac.in/';
    doc.fillColor('#C02026').font('Helvetica-Bold').fontSize(16).text('BMS', 114, footY + 22);
    doc
      .fillColor('#1B3B82')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(String(settings?.instituteName || 'INSTITUTE OF TECHNOLOGY AND MANAGEMENT').toUpperCase(), 114, footY + 41, {
        width: 315,
      });
    doc
      .fillColor('#111827')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `${settings?.address || 'Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru - 560119'}. Ph: ${settings?.phone || '080 - 2952 1171 / 6873 0444'}`,
        114,
        footY + 60,
        { width: 315 }
      );
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(
        `email : ${settings?.email || 'principal@bmsit.in'} | ${website.replace(/^https?:\/\//, '').replace(/\/$/, '')}`,
        114,
        footY + 92,
        { width: 315 }
      );
    doc
      .font('Helvetica')
      .fontSize(8)
      .text('@bmsit_m  •  bmsit_m  •  BMS Institute of Technology', 114, footY + 112, { width: 315 });

    try {
      const qrBuf = await QRCode.toBuffer(website, { width: 108, margin: 1 });
      doc.save();
      doc.rect(A4_WIDTH - 134, footY + 22, 102, 102).fill('#FFFFFF');
      doc.restore();
      safeDrawImage(doc, qrBuf, A4_WIDTH - 130, footY + 26, { width: 94, height: 94 });
    } catch {
      // QR optional
    }
  }

  /**
   * Generates a complete multi-page A4 BMSIT&M Newsletter PDF Buffer
   * ready to attach when publishing via email.
   */
  static async generatePdfBuffer(newsletter, settings) {
    const curatedItems = await this.loadCuratedItems(newsletter);
    const momentumGroups = groupCuratedItems(curatedItems);
    const monthYear = formatMonthYear(newsletter, settings);
    const includeEditorial = settings?.showEditorialPage !== false;
    const includeBackCover = settings?.showBackCover !== false;

    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      autoFirstPage: true,
      info: {
        Title: `Newsletter for the month of ${monthYear}`,
        Author: settings?.instituteName || 'BMS Institute of Technology and Management',
        Subject: newsletter?.name || `Monthly Newsletter — ${monthYear}`,
      },
    });

    const chunks = [];
    const bufferPromise = new Promise((resolve, reject) => {
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    this.drawCoverPage(doc, newsletter, settings, monthYear);
    if (includeEditorial) {
      this.drawEditorialAndTocPage(doc, settings, momentumGroups);
    }
    this.drawActivityPages(doc, settings, momentumGroups);
    if (includeBackCover) {
      await this.drawBackCoverPage(doc, settings);
    }

    doc.end();
    const pdfBuffer = await bufferPromise;
    const safeMonth = monthYear.replace(/[^\w\s-]+/g, '').trim().replace(/\s+/g, '_');
    const filename = `${safeMonth || 'Monthly'}_Newsletter.pdf`;

    return { buffer: pdfBuffer, filename, monthYear };
  }
}

module.exports = { NewsletterPdfService, formatMonthYear };
