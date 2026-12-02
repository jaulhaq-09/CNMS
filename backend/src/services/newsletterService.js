const mongoose = require('mongoose');
const Event = require('../models/Event');
const Publication = require('../models/Publication');
const Patent = require('../models/Patent');
const FacultyAchievement = require('../models/FacultyAchievement');
const NptelCourse = require('../models/NptelCourse');
const Newsletter = require('../models/Newsletter');
const NewsletterTemplate = require('../models/NewsletterTemplate');
const Report = require('../models/Report');
const Settings = require('../models/Settings');
const User = require('../models/User');
const SettingsService = require('./settingsService');
const EmailService = require('./emailService');
const { buildNewsletterRecipientQuery } = require('../utils/newsletterRecipients');
const { MOMENTUM_SECTIONS, groupCuratedItems, cleanReportText } = require('../utils/momentumSections');
const aiService = require('./aiService');
const logger = require('../utils/logger');
const {
  BMS_LOGO_DATA_URL,
  BMS_CAMPUS_PHOTO_DATA_URL,
  FOUNDER_1_DATA_URL,
  FOUNDER_2_DATA_URL,
  PRINCIPAL_DATA_URL,
  BACKCOVER_PHOTO_DATA_URL,
} = require('../assets/publicationAssets');

const CATEGORY_LABELS = {
  EVENTS_CONDUCTED: 'Events Conducted',
  RESOURCE_PERSON: 'Faculty as Resource Person',
  WORKSHOP_ORGANIZED: 'Student Workshops / Events Organized',
  ALUMNI_INTERACTION: 'Alumni Interaction',
  FDP_ORGANIZED: 'Faculty FDP Organized',
  SPORTS_NCC: 'Sports and NCC Events',
  OTHER: 'Other Activities',
};

const MONTHLY_REPORT_CATEGORY_ORDER = [
  'MOU',
  'STUDENT_ACHIEVEMENT',
  'PROFESSIONAL_ACTIVITY',
  'WORKSHOP_ORGANIZED',
  'INDUSTRIAL_VISIT',
  'FACULTY_AWARD',
  'RESOURCE_PERSON',
  'FDP_ORGANIZED',
  'COLLABORATIVE_RESEARCH',
  'PUBLICATION',
  'PATENT',
  'BICEP_ACTIVITY',
  'ALUMNI_INTERACTION',
  'CLUB_ACTIVITY',
  'NSS',
  'NCC',
  'SPORTS',
  'PLACEMENT_ACTIVITY',
  'HEC_EVENT',
  'EVENTS_CONDUCTED',
  'SPORTS_NCC',
  'OTHER',
  'ACHIEVEMENT',
  'NPTEL',
];
const MONTHLY_REPORT_CATEGORY_POSITION = new Map(
  MONTHLY_REPORT_CATEGORY_ORDER.map((category, index) => [category, index])
);

const APP_URL = process.env.APP_URL || 'http://localhost:5000';

const photoSrc = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || String(url).startsWith('data:')) return url;
  return `${APP_URL}${String(url).startsWith('/') ? '' : '/'}${url}`;
};

// Escape user-entered text before it goes into the newsletter HTML,
// so a title like <script>…</script> shows as plain text instead of running.
const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isAutoReportTitle = (title = '') => /\s-\s\d{4}-\d{2}-\d{2}$/.test(String(title).trim());

const estimateTextHeight = (text = '', extra = 0) => {
  const str = String(text || '').trim();
  if (!str) return extra;
  const lines = str
    .split(/\r?\n/)
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 86)), 0);
  return 12 + lines * 19 + extra;
};

const estimatePhotosHeight = (photos = []) => {
  const count = Math.min(Array.isArray(photos) ? photos.length : 0, 4);
  if (count === 0) return 0;
  if (count === 1) return 210;
  if (count === 2) return 165;
  return 320;
};

class NewsletterService {
  static async getDefaultTemplate() {
    const mprTemplate = await NewsletterTemplate.findOne({ isMprTemplate: true });
    if (mprTemplate) return mprTemplate;
    return await NewsletterTemplate.findOne({ name: 'Default' });
  }

  static async generateNewsletter(startDate, endDate, templateId, createdBy, departmentId = null) {
    try {
      const settings = await SettingsService.getSettings();

      // End date is inclusive: count everything up to 23:59:59 on that day.
      const endOfDay = new Date(endDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      const dateFilter = { $gte: new Date(startDate), $lte: endOfDay };

      // Department newsletter: only that department's content.
      // No departmentId (Super Admin only) = college-wide.
      const deptFilter = departmentId ? { department: departmentId } : {};
      const eventDeptFilter = departmentId
        ? { $or: [{ department: departmentId }, { coDepartments: departmentId }] }
        : {};

      const [events, publications, patents, achievements, nptelCourses] = await Promise.all([
        Event.find({ status: 'APPROVED', eventDate: dateFilter, departmentVisible: true, ...eventDeptFilter })
          .populate('department')
          .populate('coDepartments', 'name')
          .sort({ eventDate: 1 }),
        Publication.find({ status: 'APPROVED', createdAt: dateFilter, ...deptFilter })
          .populate('department')
          .sort({ createdAt: 1 }),
        Patent.find({ status: 'APPROVED', createdAt: dateFilter, ...deptFilter })
          .populate('department')
          .sort({ createdAt: 1 }),
        FacultyAchievement.find({ status: 'APPROVED', createdAt: dateFilter, ...deptFilter })
          .populate('department')
          .populate('submittedBy', 'firstName lastName')
          .sort({ createdAt: 1 }),
        // NptelCourse has no approval `status` field on its schema — it's
        // logged directly, not routed through the review workflow — so
        // this filters by completionDate only.
        NptelCourse.find({ completionDate: dateFilter, ...deptFilter })
          .populate('department')
          .populate('faculty', 'firstName lastName')
          .sort({ completionDate: 1 }),
      ]);

      if (
        events.length === 0 &&
        publications.length === 0 &&
        patents.length === 0 &&
        achievements.length === 0 &&
        nptelCourses.length === 0
      ) {
        throw new Error('No approved content found for this period');
      }

      let template;
      if (templateId) {
        template = await NewsletterTemplate.findById(templateId);
        if (!template) throw new Error('Template not found');
      } else {
        template = await this.getDefaultTemplate();
      }
      if (!template) {
        throw new Error(
          'No newsletter template found. Please create one, or ask an admin to designate an MPR template.'
        );
      }

      const groupedByCategory = {};
      events.forEach((event) => {
        const cat = event.activityCategory || 'EVENTS_CONDUCTED';
        if (!groupedByCategory[cat]) groupedByCategory[cat] = [];
        groupedByCategory[cat].push(event);
      });

      const compiledHtml = this.generateNewsletterHTML({
        settings,
        groupedByCategory,
        publications,
        patents,
        achievements,
        nptelCourses,
        startDate,
        endDate,
      });

      const newsletterName = `${settings.instituteName} Newsletter — Volume ${settings.currentVolume}, Issue ${settings.currentIssue}`;

      const newsletter = new Newsletter({
        name: newsletterName,
        description: `Newsletter covering ${startDate} to ${endDate}`,
        compiledHtml,
        template: template._id,
        periodStartDate: startDate,
        periodEndDate: endDate,
        status: 'DRAFT',
        createdBy,
        department: departmentId || undefined,
        includedEvents: events.map((event, idx) => ({ eventId: event._id, position: idx })),
        includedPublications: publications.map((pub, idx) => ({
          publicationId: pub._id,
          position: idx,
        })),
        recipients: {
          // Department newsletter goes to that department's faculty and
          // coordinators. A college-wide one (Super Admin only) also
          // goes to Super Admins.
          roles: departmentId ? ['FACULTY', 'COORDINATOR'] : ['FACULTY', 'COORDINATOR', 'SUPER_ADMIN'],
          // Empty = no department filter, so a college-wide issue reaches everyone.
          departments: departmentId ? [departmentId] : [],
          // Number of items compiled into this issue (not a recipient count).
          totalCount:
            events.length + publications.length + patents.length + achievements.length + nptelCourses.length,
        },
      });

      await newsletter.save();

      template.usageCount = (template.usageCount || 0) + 1;
      template.lastUsedAt = new Date();
      await template.save();

      // Auto-advance the issue counter so the next generated newsletter
      // doesn't need manual renumbering in Settings every time.
      await SettingsService.updateSettings({ currentIssue: settings.currentIssue + 1 }, createdBy);

      logger.info(`Newsletter generated: ${newsletter._id}`);

      return newsletter;
    } catch (error) {
      logger.error('Generate newsletter error:', error.message);
      throw error;
    }
  }

  static async generateFromConsolidatedReport(reportId, templateId, createdBy) {
    try {
      const report = await Report.findById(reportId);
      if (!report) throw new Error('Consolidated report not found');
      if (report.type !== 'INSTITUTIONAL_REPORT' || report.status !== 'CONSOLIDATED') {
        throw new Error('Only a consolidated institutional report can be used to create a newsletter');
      }

      const existing = await Newsletter.findOne({ sourceReport: report._id });
      if (existing) return { newsletter: existing, alreadyCreated: true };

      const curatedItems = (report.curatedItems || []).filter((item) => item.included !== false);
      if (curatedItems.length === 0) {
        throw new Error('This consolidated report has no curated activities to publish');
      }

      const settings = await SettingsService.getSettings();
      let template;
      if (templateId) {
        template = await NewsletterTemplate.findById(templateId);
        if (!template) throw new Error('Template not found');
      } else {
        template = await this.getDefaultTemplate();
      }
      if (!template) {
        throw new Error(
          'No newsletter template found. Please create one, or ask an admin to designate an MPR template.'
        );
      }

      const itemDates = curatedItems
        .map((item) => (item.date ? new Date(item.date) : null))
        .filter((date) => date && !Number.isNaN(date.getTime()))
        .sort((a, b) => a - b);
      const fallbackDate = new Date(report.createdAt || Date.now());
      const periodStartDate = itemDates[0] || fallbackDate;
      const periodEndDate = itemDates[itemDates.length - 1] || fallbackDate;
      const compiledHtml = this.generateConsolidatedNewsletterHTML({
        settings,
        report,
        curatedItems,
        startDate: periodStartDate,
        endDate: periodEndDate,
      });

      const includedEvents = [];
      const includedPublications = [];
      curatedItems.forEach((it, idx) => {
        const rawId = it.id || it._id;
        if (!mongoose.Types.ObjectId.isValid(rawId)) return;
        if (it.sourceModel === 'Publication' || it.type === 'PUBLICATION') {
          includedPublications.push({ publicationId: rawId, position: idx });
        } else if (!it.sourceModel || it.sourceModel === 'Event' || it.type === 'EVENT') {
          includedEvents.push({ eventId: rawId, position: idx });
        }
      });

      const newsletter = new Newsletter({
        name: `${settings.instituteName} Newsletter — Volume ${settings.currentVolume}, Issue ${settings.currentIssue}`,
        description: `Coordinator-curated content consolidated from ${report.sourceReportIds?.length || 0} cluster reports.`,
        compiledHtml,
        template: template._id,
        sourceReport: report._id,
        includedEvents,
        includedPublications,
        periodStartDate,
        periodEndDate,
        status: 'DRAFT',
        createdBy,
        recipients: {
          roles: ['FACULTY', 'COORDINATOR', 'SUPER_ADMIN'],
          departments: [],
          totalCount: curatedItems.length,
        },
      });

      try {
        await newsletter.save();
      } catch (error) {
        if (error.code === 11000) {
          const createdNewsletter = await Newsletter.findOne({ sourceReport: report._id });
          if (createdNewsletter) return { newsletter: createdNewsletter, alreadyCreated: true };
        }
        throw error;
      }

      template.usageCount = (template.usageCount || 0) + 1;
      template.lastUsedAt = new Date();
      await template.save();
      await SettingsService.updateSettings({ currentIssue: settings.currentIssue + 1 }, createdBy);

      logger.info(`Newsletter generated from consolidated report ${report._id}: ${newsletter._id}`);
      return { newsletter, alreadyCreated: false };
    } catch (error) {
      logger.error('Generate newsletter from consolidated report error:', error.message);
      throw error;
    }
  }

  static generateConsolidatedNewsletterHTML({ settings, report, curatedItems, startDate, endDate }) {
    const monthYear =
      (settings.monthYear && String(settings.monthYear).trim()) ||
      new Date(startDate).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    const momentumGroups = this.groupCuratedItems(curatedItems);
    const includeEditorial = settings.showEditorialPage !== false;
    const includeBackCover = settings.showBackCover !== false;
    const activityStartPage = includeEditorial ? 3 : 2;

    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <title>${esc(settings.instituteName || 'BMSIT&M')} - Monthly Newsletter</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400&family=Montserrat:wght@400;500;600;700&display=swap');
            * { box-sizing: border-box; }
            body {
              margin: 0;
              padding: 0;
              font-family: 'Merriweather', Georgia, serif;
              color: #1a1a1a;
              background-color: #f3f4f6;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .newsletter-container {
              max-width: 210mm;
              margin: 20px auto;
              background: #ffffff;
              box-shadow: 0 4px 25px rgba(0,0,0,0.1);
            }
            .page {
              width: 210mm;
              min-height: 297mm;
              padding: 14mm 16mm;
              background: #ffffff;
              position: relative;
              box-sizing: border-box;
              page-break-before: always;
              break-before: page;
            }
            .page-first {
              page-break-before: avoid;
              break-before: avoid;
            }
            .double-bordered-page {
              border: 3px double #1B2340;
              padding: 10mm 12mm;
              min-height: 270mm;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              box-sizing: border-box;
            }
            .running-header {
              border-bottom: 2px solid #1B2340;
              padding-bottom: 8px;
              margin-bottom: 14px;
              display: flex;
              align-items: center;
              gap: 12px;
            }
            .running-footer {
              border-top: 1px solid #D0D5DD;
              padding-top: 6px;
              margin-top: 14px;
              display: flex;
              justify-content: space-between;
              font-family: 'Montserrat', sans-serif;
              font-size: 10px;
              color: #667085;
            }
            .section-banner {
              background-color: #FCE8D5;
              color: #9A4B13;
              font-family: 'Montserrat', sans-serif;
              font-weight: 700;
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.6px;
              padding: 5px 10px;
              border-left: 4px solid #C9962C;
              margin: 14px 0 8px 0;
              page-break-after: avoid;
              break-after: avoid;
            }
            .activity-card {
              margin-bottom: 12px;
              font-size: 12px;
              line-height: 1.6;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            @media print {
              @page {
                size: A4 portrait;
                margin: 0;
              }
              body {
                background: none !important;
              }
              .newsletter-container {
                margin: 0 !important;
                box-shadow: none !important;
                max-width: 100% !important;
                width: 100% !important;
              }
              .page {
                width: 100% !important;
                min-height: 297mm !important;
                height: auto !important;
              }
            }
          </style>
        </head>
        <body>
          <div class="newsletter-container">
            ${this.renderCoverPage(settings, monthYear)}
            ${includeEditorial ? this.renderEditorialAndTOCPage(settings, momentumGroups) : ''}
            ${this.renderActivityPages(momentumGroups, activityStartPage)}
            ${includeBackCover ? this.renderBackCoverPage(settings) : ''}
          </div>
        </body>
      </html>
    `;
  }

  static groupCuratedItems(curatedItems = []) {
    return groupCuratedItems(curatedItems);
  }

  static renderPublicationItem(item) {
    const authors = Array.isArray(item.authors)
      ? item.authors.join(', ')
      : item.facultyName || 'Faculty Member';
    const doi = item.doi && item.doi !== 'N/A' ? ` DOI: ${esc(item.doi)}.` : '';
    const indexing = Array.isArray(item.indexing) && item.indexing.length > 0
      ? ` <span style="display:inline-block; padding:1px 5px; font-size:10px; font-weight:700; background:#FEF3F2; color:#B42318; border:1px solid #FECDCA; border-radius:3px;">${esc(item.indexing.join(', '))}</span>`
      : '';
    const remarks = item.coordinatorRemarks
      ? `<div style="margin-top:4px; font-size:11px; font-weight:600; color:#8F6317; background:#FBF3E7; padding:2px 8px; border-radius:3px; display:inline-block;">Coordinator Note: ${esc(item.coordinatorRemarks)}</div>`
      : '';

    return `
      <div class="activity-card" style="margin-bottom:10px; font-size:12px; line-height:1.6;">
        <div style="display:flex; align-items:flex-start; gap:8px;">
          <span style="font-weight:700; color:#18224B; font-size:14px; line-height:1.2; min-width:12px;">&bull;</span>
          <div style="flex:1;">
            <strong>${esc(authors)}</strong>. &ldquo;${esc(item.title || 'Untitled Publication')}&rdquo;
            <em>${esc(item.journalOrConference || item.description || '')}</em>${doi}${indexing}
            ${remarks}
          </div>
        </div>
      </div>
    `;
  }

  static renderPatentItem(item) {
    const inventors = Array.isArray(item.inventors) && item.inventors.length > 0
      ? item.inventors.join(', ')
      : item.facultyName || 'Inventor';
    const statusText = item.grantStatus === 'GRANTED' || item.grantDate ? 'granted for' : 'published for';
    const dateText = item.grantDate
      ? ` on ${new Date(item.grantDate).toLocaleDateString()}`
      : item.filingDate
      ? ` (Filed: ${new Date(item.filingDate).toLocaleDateString()})`
      : '';
    const remarks = item.coordinatorRemarks
      ? `<div style="margin-top:4px; font-size:11px; font-weight:600; color:#8F6317; background:#FBF3E7; padding:2px 8px; border-radius:3px; display:inline-block;">Coordinator Note: ${esc(item.coordinatorRemarks)}</div>`
      : '';

    return `
      <div class="activity-card" style="margin-bottom:10px; font-size:12px; line-height:1.6;">
        <div style="display:flex; align-items:flex-start; gap:8px;">
          <span style="font-weight:700; color:#18224B; font-size:14px; line-height:1.2; min-width:12px;">&bull;</span>
          <div style="flex:1;">
            <strong>${esc(inventors)}</strong> has been ${statusText} a patent titled &ldquo;${esc(item.title || 'Untitled Patent')}&rdquo; ${esc(item.description || '')}${dateText}.
            ${remarks}
          </div>
        </div>
      </div>
    `;
  }

  static renderTextBlock(item) {
    if (item.type === 'PUBLICATION') return this.renderPublicationItem(item);
    if (item.type === 'PATENT') return this.renderPatentItem(item);

    const dateStr = item.date && !Number.isNaN(new Date(item.date).getTime())
      ? ` on ${new Date(item.date).toLocaleDateString()}`
      : '';
    const cleanedTitle = cleanReportText(item.title || '');
    const cleanedDesc = cleanReportText(item.description || '');
    const hideAutoTitle = isAutoReportTitle(item.title) && Boolean(cleanedDesc);
    const remarks = item.coordinatorRemarks
      ? `<div style="margin-top:4px; font-size:11px; font-weight:600; color:#8F6317; background:#FBF3E7; padding:2px 8px; border-radius:3px; display:inline-block;">Coordinator Note: ${esc(cleanReportText(item.coordinatorRemarks))}</div>`
      : '';

    const bodyHtml = hideAutoTitle
      ? `<span style="white-space:pre-line;">${esc(cleanedDesc)}</span>`
      : `<strong>${esc(cleanedTitle || 'Activity')}</strong>${dateStr}${cleanedDesc ? `. <span style="white-space:pre-line;">${esc(cleanedDesc)}</span>` : ''}`;

    return `
      <div class="activity-card" style="margin-bottom:8px; font-size:12px; line-height:1.6;">
        <div style="display:flex; align-items:flex-start; gap:8px;">
          <span style="font-weight:700; color:#18224B; font-size:14px; line-height:1.2; min-width:12px;">&bull;</span>
          <div style="flex:1;">
            <div>${bodyHtml}</div>
            ${remarks}
          </div>
        </div>
      </div>
    `;
  }

  static renderPhotosBlock(photos = []) {
    const list = Array.isArray(photos) ? photos.slice(0, 4) : [];
    if (list.length === 0) return '';

    if (list.length === 1) {
      const p = list[0];
      const src = photoSrc(p.url || p);
      const caption = p.caption || '';
      return `
        <div style="width:68%; margin:8px auto 10px auto; border:1px solid #D0D5DD; border-radius:4px; overflow:hidden; background:#FAF8F5;">
          <img src="${esc(src)}" alt="${esc(caption || 'Photo 1')}" style="width:100%; height:190px; object-fit:cover; display:block;" />
          ${caption ? `<div style="padding:3px 6px; font-size:10px; font-style:italic; color:#475467; background:#FAF8F5; border-top:1px solid #E4E7EC; text-align:center;">${esc(caption)}</div>` : ''}
        </div>
      `;
    }

    return `
      <div style="display:flex; flex-wrap:wrap; gap:10px; margin:8px 0 10px 18px;">
        ${list.map((p, pIdx) => {
          const src = photoSrc(p.url || p);
          const caption = p.caption || '';
          return `
            <div style="flex:1 1 45%; max-width:48%; border:1px solid #D0D5DD; border-radius:4px; overflow:hidden; background:#FAF8F5;">
              <img src="${esc(src)}" alt="${esc(caption || `Photo ${pIdx + 1}`)}" style="width:100%; height:145px; object-fit:cover; display:block;" />
              ${caption ? `<div style="padding:3px 6px; font-size:10px; font-style:italic; color:#475467; background:#FAF8F5; border-top:1px solid #E4E7EC; text-align:center;">${esc(caption)}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  static renderAfterBlock(text = '') {
    const cleaned = cleanReportText(text);
    if (!cleaned) return '';
    return `
      <div style="margin:6px 0 10px 20px; font-size:12px; line-height:1.6; white-space:pre-line;">
        ${esc(cleaned)}
      </div>
    `;
  }

  static renderGenericItem(item) {
    return `${this.renderTextBlock(item)}${this.renderPhotosBlock(item.photos)}${this.renderAfterBlock(item.descriptionAfter)}`;
  }

  static renderRunningHeader() {
    return `
      <div class="running-header">
        <img src="${BMS_LOGO_DATA_URL}" alt="BMS Crest" style="width:40px; height:auto; object-fit:contain;" />
        <div style="flex:1; text-align:left;">
          <h4 style="font-family:'Cinzel', serif; font-size:13px; font-weight:800; color:#18224B; margin:0; letter-spacing:0.3px;">
            BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT
          </h4>
          <p style="font-family:'Montserrat', sans-serif; font-size:9.5px; color:#475467; margin:2px 0 0;">
            Avalahalli, Doddaballapur Main Road, Bengaluru – 560119 &bull; www.bmsit.ac.in
          </p>
        </div>
      </div>
    `;
  }

  static renderRunningFooter(pageNo) {
    return `
      <div class="running-footer">
        <span>BMSIT&M Monthly Newsletter</span>
        <span style="font-weight:700; color:#18224B;">${pageNo} | Page</span>
      </div>
    `;
  }

  static renderActivityPages(momentumGroups, startIndex = 3) {
    if (!momentumGroups || momentumGroups.length === 0) {
      return `
        <div class="page">
          <div class="double-bordered-page">
            ${this.renderRunningHeader()}
            <div style="text-align:center; padding:40px 20px; font-size:13px; color:#667085;">
              No activities reported for this period.
            </div>
            ${this.renderRunningFooter(startIndex)}
          </div>
        </div>
      `;
    }

    const PAGE_MAX_H = 760;
    const HEADER_H = 38;
    const pages = [];
    let current = [];
    let usedH = 0;

    const flush = () => {
      if (current.length > 0) {
        pages.push(current);
        current = [];
        usedH = 0;
      }
    };

    const pushBlock = (block, h) => {
      if (usedH > 0 && usedH + h > PAGE_MAX_H) {
        flush();
      }
      current.push(block);
      usedH += h;
    };

    momentumGroups.forEach((group) => {
      const firstItem = group.items[0];
      const firstText = firstItem?.description || firstItem?.title || '';
      const firstH = estimateTextHeight(firstText, firstItem?.coordinatorRemarks ? 24 : 0);

      if (usedH > 0 && usedH + HEADER_H + firstH > PAGE_MAX_H) {
        flush();
      }

      current.push({ kind: 'header', title: group.title });
      usedH += HEADER_H;

      group.items.forEach((item) => {
        const textSource =
          item.type === 'PUBLICATION' || item.type === 'PATENT'
            ? `${item.title || ''} ${item.description || ''}`
            : isAutoReportTitle(item.title)
            ? item.description || item.title
            : `${item.title || ''} ${item.description || ''}`;

        const textH = estimateTextHeight(textSource, item.coordinatorRemarks ? 24 : 0);
        pushBlock({ kind: 'text', item }, textH);

        if (item.type !== 'PUBLICATION' && item.type !== 'PATENT') {
          if (Array.isArray(item.photos) && item.photos.length > 0) {
            pushBlock({ kind: 'photos', photos: item.photos }, estimatePhotosHeight(item.photos));
          }
          if (item.descriptionAfter && String(item.descriptionAfter).trim()) {
            pushBlock(
              { kind: 'after', text: item.descriptionAfter },
              estimateTextHeight(item.descriptionAfter, 4)
            );
          }
        }
      });
    });

    flush();

    let currentPageNumber = startIndex;
    return pages.map((pageSlice) => {
      const pageHtml = `
        <div class="page">
          <div class="double-bordered-page">
            ${this.renderRunningHeader()}
            <div style="flex:1;">
              ${pageSlice.map((entry) => {
                if (entry.kind === 'header') {
                  return `<div class="section-banner">${esc(entry.title)}</div>`;
                }
                if (entry.kind === 'text') {
                  return this.renderTextBlock(entry.item);
                }
                if (entry.kind === 'photos') {
                  return this.renderPhotosBlock(entry.photos);
                }
                if (entry.kind === 'after') {
                  return this.renderAfterBlock(entry.text);
                }
                return '';
              }).join('')}
            </div>
            ${this.renderRunningFooter(currentPageNumber)}
          </div>
        </div>
      `;
      currentPageNumber += 1;
      return pageHtml;
    }).join('');
  }

  // Kept for possible future use
  static async generateAIDraft(events, instituteName) {
    const deptNames = [...new Set(events.map((e) => e.department?.name).filter(Boolean))];
    const departmentName = deptNames.length === 1 ? deptNames[0] : instituteName;

    return aiService.generateNewsletterDraft(events, departmentName);
  }

  static generateNewsletterHTML({
    settings,
    groupedByCategory,
    publications,
    patents,
    achievements,
    nptelCourses,
    startDate,
    endDate,
  }) {
    const curatedItems = [];

    Object.entries(groupedByCategory || {}).forEach(([catKey, events]) => {
      (events || []).forEach((e) => {
        curatedItems.push({
          type: 'EVENT',
          category: catKey,
          title: e.eventName,
          description: e.description,
          descriptionAfter: e.descriptionAfter || '',
          date: e.eventDate,
          photos: e.photos,
          departmentName: e.department?.name || '',
          facultyName: e.submittedBy ? `${e.submittedBy.firstName} ${e.submittedBy.lastName}` : '',
        });
      });
    });

    (publications || []).forEach((p) => {
      curatedItems.push({
        type: 'PUBLICATION',
        category: 'PUBLICATIONS',
        title: p.title,
        authors: p.authors,
        journalOrConference: p.venueName,
        doi: p.doi,
        indexing: p.indexing,
        date: p.createdAt,
        departmentName: p.department?.name || '',
      });
    });

    (patents || []).forEach((p) => {
      curatedItems.push({
        type: 'PATENT',
        category: 'PATENTS',
        title: p.title,
        inventors: p.inventors,
        description: `by ${p.grantingAuthority || ''}`,
        grantDate: p.grantDate,
        filingDate: p.filingDate,
        grantStatus: p.grantStatus,
        date: p.createdAt,
        departmentName: p.department?.name || '',
      });
    });

    (achievements || []).forEach((a) => {
      curatedItems.push({
        type: 'ACHIEVEMENT',
        category: 'FACULTY_AWARD',
        title: a.title || 'Faculty Achievement',
        description: a.description,
        facultyName: a.submittedBy ? `${a.submittedBy.firstName} ${a.submittedBy.lastName}` : '',
        date: a.createdAt,
        departmentName: a.department?.name || '',
      });
    });

    (nptelCourses || []).forEach((c) => {
      curatedItems.push({
        type: 'NPTEL',
        category: 'OTHER',
        title: `NPTEL: ${c.courseName}`,
        description: `Completed ${c.platform || 'NPTEL'} course (${c.duration || ''})${c.score ? ` with score ${c.score}` : ''}`,
        facultyName: c.faculty ? `${c.faculty.firstName} ${c.faculty.lastName}` : '',
        date: c.completionDate,
        departmentName: c.department?.name || '',
      });
    });

    return this.generateConsolidatedNewsletterHTML({
      settings,
      report: { name: `${settings.instituteName || 'BMSIT&M'} Monthly Newsletter` },
      curatedItems,
      startDate,
      endDate,
    });
  }

  static renderCoverPage(settings, monthYear) {
    if (settings.coverMode === 'full-page' && settings.coverImageUrl) {
      return `
        <div class="page page-first" style="padding:0; overflow:hidden;">
          <img src="${esc(photoSrc(settings.coverImageUrl))}" alt="Newsletter Cover" style="width:100%; height:297mm; object-fit:cover; display:block;" />
        </div>
      `;
    }

    const volume = settings.currentVolume || 12;
    const issue = settings.currentIssue != null ? String(settings.currentIssue).padStart(2, '0') : '02';
    const logoSrc = BMS_LOGO_DATA_URL;
    const campusSrc =
      settings.coverMode === 'custom-hero' && settings.coverImageUrl
        ? photoSrc(settings.coverImageUrl)
        : BMS_CAMPUS_PHOTO_DATA_URL;
    const ribbonBg =
      settings.coverAccent === 'emerald'
        ? 'linear-gradient(90deg, #065F46 0%, #059669 100%)'
        : settings.coverAccent === 'navy-gold'
        ? 'linear-gradient(90deg, #1B2340 0%, #8F6317 100%)'
        : 'linear-gradient(90deg, #18224B 0%, #2A3B82 100%)';

    return `
      <div class="page page-first" style="display:flex; flex-direction:column; justify-content:space-between; padding:12mm 14mm 10mm;">
        <!-- Top Institutional Crest Header -->
        <div style="text-align:center; border-bottom:3px solid #1B2340; padding-bottom:12px;">
          <div style="display:flex; align-items:center; justify-content:center; gap:16px;">
            <img src="${logoSrc}" alt="BMS Crest" style="width:70px; height:auto; object-fit:contain;" />
            <div style="text-align:center;">
              <h1 style="font-family:'Cinzel', 'Merriweather', serif; font-size:24px; font-weight:800; color:#18224B; margin:0; line-height:1.2; letter-spacing:0.5px;">
                BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT
              </h1>
              <p style="font-family:'Montserrat', sans-serif; font-size:11px; font-weight:600; color:#8F6317; margin:4px 0 0; text-transform:uppercase; letter-spacing:0.5px;">
                An Autonomous Institute Under VTU, Accredited by NBA and NAAC
              </p>
              <p style="font-family:'Montserrat', sans-serif; font-size:10px; color:#475467; margin:2px 0 0;">
                Avalahalli, Doddaballapur Main Road, Yelahanka, Bengaluru – 560119
              </p>
            </div>
          </div>
        </div>

        <!-- Volume and Issue Royal Blue Ribbon Banner -->
        <div style="background:${ribbonBg}; color:#ffffff; padding:10px 20px; font-family:'Montserrat', sans-serif; font-weight:700; font-size:13px; text-transform:uppercase; letter-spacing:1px; margin:16px 0; border-radius:4px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 6px rgba(0,0,0,0.15);">
          <span>Volume - ${volume}, Issue &ndash; ${issue}</span>
          <span style="color:#FCE8D5;">Monthly Newsletter / ${esc(monthYear)}</span>
        </div>

        <!-- Cover Photo Architecture Montage -->
        <div style="flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center; margin:10px 0;">
          <div style="width:100%; border:2px solid #C9962C; border-radius:8px; overflow:hidden; box-shadow:0 4px 15px rgba(0,0,0,0.12); position:relative;">
            <img src="${campusSrc}" alt="BMSIT&M Campus" style="width:100%; height:460px; object-fit:cover; display:block;" />
            <div style="position:absolute; bottom:0; left:0; right:0; background:linear-gradient(transparent, rgba(27,35,64,0.95)); padding:20px; color:#ffffff;">
              <h2 style="font-family:'Cinzel', serif; font-size:20px; margin:0 0 4px; color:#FBEBC9; font-weight:700;">
                CAMPUS PULSE &bull; ACADEMIC EXCELLENCE
              </h2>
              <p style="font-family:'Montserrat', sans-serif; font-size:11px; margin:0; opacity:0.9;">
                Showcasing innovations, research triumphs, faculty milestones, and student achievements
              </p>
            </div>
          </div>
        </div>

        <!-- Cover Footer Gold Divider -->
        <div style="border-top:2px solid #C9962C; padding-top:10px; display:flex; justify-content:space-between; align-items:center; font-family:'Montserrat', sans-serif; font-size:10px; color:#475467;">
          <span>&copy; BMS Institute of Technology & Management</span>
          <span style="font-weight:600; color:#18224B;">www.bmsit.ac.in &bull; info@bmsit.in</span>
        </div>
      </div>
    `;
  }

  static renderEditorialAndTOCPage(settings, momentumGroups = []) {
    const founder1 = FOUNDER_1_DATA_URL;
    const founder2 = FOUNDER_2_DATA_URL;
    const principal = PRINCIPAL_DATA_URL;
    const principalName = settings.principalName || 'Dr. Sanjay H A';
    const principalTitle = settings.principalTitle || 'Principal, BMSIT&M';

    return `
      <div class="page" style="display:flex; flex-direction:column; justify-content:space-between; padding:12mm 14mm 10mm;">
        <!-- Founders Header -->
        <div style="border-bottom:2px solid #1B2340; padding-bottom:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div style="text-align:center; width:130px;">
              <img src="${founder1}" alt="Late Sri B. M. Sreenivasaiah" style="width:75px; height:90px; object-fit:cover; border-radius:4px; border:1px solid #C9962C; display:block; margin:0 auto;" />
              <p style="font-family:'Montserrat', sans-serif; font-size:9px; font-weight:700; color:#1B2340; margin:4px 0 0;">Late Sri B. M. Sreenivasaiah</p>
              <p style="font-family:'Montserrat', sans-serif; font-size:8px; color:#667085; margin:0;">Founder</p>
            </div>
            <div style="text-align:center; flex:1; padding:0 12px;">
              <h2 style="font-family:'Cinzel', serif; font-size:18px; font-weight:800; color:#18224B; margin:0; letter-spacing:1px;">
                B.M.S. EDUCATIONAL TRUST
              </h2>
              <p style="font-family:'Montserrat', sans-serif; font-size:10px; color:#8F6317; font-weight:600; margin:4px 0 0;">
                BMS INSTITUTE OF TECHNOLOGY & MANAGEMENT
              </p>
              <p style="font-family:'Montserrat', sans-serif; font-size:9px; color:#475467; margin:2px 0 0;">
                Yelahanka, Bengaluru – 560119 &bull; www.bmsit.ac.in
              </p>
            </div>
            <div style="text-align:center; width:130px;">
              <img src="${founder2}" alt="Late Sri B. S. Narayan" style="width:75px; height:90px; object-fit:cover; border-radius:4px; border:1px solid #C9962C; display:block; margin:0 auto;" />
              <p style="font-family:'Montserrat', sans-serif; font-size:9px; font-weight:700; color:#1B2340; margin:4px 0 0;">Late Sri B. S. Narayan</p>
              <p style="font-family:'Montserrat', sans-serif; font-size:8px; color:#667085; margin:0;">Donor Trustee</p>
            </div>
          </div>
        </div>

        <!-- Vision and Mission Box -->
        <div style="background:#FAF8F5; border:1px solid #E4E7EC; border-left:4px solid #C9962C; border-radius:4px; padding:10px 14px; margin-bottom:12px;">
          <div style="display:flex; gap:16px;">
            <div style="flex:1;">
              <h3 style="font-family:'Montserrat', sans-serif; font-size:11px; font-weight:700; color:#9A4B13; margin:0 0 3px; text-transform:uppercase;">Vision</h3>
              <p style="font-size:10px; line-height:1.45; color:#344054; margin:0;">
                ${esc(settings.vision || 'To emerge as one of the finest technical institutions of higher learning, to develop engineering professionals who are technically competent, ethical and environment friendly for betterment of society.')}
              </p>
            </div>
            <div style="flex:1;">
              <h3 style="font-family:'Montserrat', sans-serif; font-size:11px; font-weight:700; color:#9A4B13; margin:0 0 3px; text-transform:uppercase;">Mission</h3>
              <p style="font-size:10px; line-height:1.45; color:#344054; margin:0;">
                ${esc(settings.mission || '1. Accomplish stimulating learning environment through high quality academic instruction, innovation and industry-institute interface. 2. Through collaborative research promote technology development and societal benefits. 3. Establish an effective governance and value-based education.')}
              </p>
            </div>
          </div>
        </div>

        <!-- Principal Presentation Ribbon -->
        <div style="display:flex; align-items:center; gap:14px; background:#F0F4FA; border:1px solid #D0D5DD; border-radius:4px; padding:8px 14px; margin-bottom:12px;">
          <img src="${principal}" alt="${esc(principalName)}" style="width:50px; height:58px; object-fit:cover; border-radius:3px; border:1px solid #18224B;" />
          <div>
            <p style="font-family:'Montserrat', sans-serif; font-size:10px; text-transform:uppercase; color:#8F6317; font-weight:700; margin:0;">Presented By</p>
            <h4 style="font-size:13px; font-weight:700; color:#18224B; margin:2px 0 0;">${esc(principalName)}</h4>
            <p style="font-size:10px; color:#475467; margin:0;">${esc(principalTitle)}</p>
          </div>
        </div>

        <!-- Table of Contents Table -->
        <div style="flex:1; margin-bottom:12px;">
          <h3 style="font-family:'Montserrat', sans-serif; font-size:11px; font-weight:700; color:#18224B; text-transform:uppercase; letter-spacing:0.5px; margin:0 0 6px; border-bottom:1.5px solid #C9962C; padding-bottom:3px;">
            Table of Contents
          </h3>
          <table style="width:100%; border-collapse:collapse; font-size:10px; font-family:'Montserrat', sans-serif;">
            <thead>
              <tr style="background:#18224B; color:#ffffff;">
                <th style="padding:4px 8px; text-align:left; border:1px solid #18224B; width:35px;">Sl.</th>
                <th style="padding:4px 8px; text-align:left; border:1px solid #18224B;">Momentum Category</th>
                <th style="padding:4px 8px; text-align:center; border:1px solid #18224B; width:70px;">Count</th>
              </tr>
            </thead>
            <tbody>
              ${momentumGroups.map((g, idx) => `
                <tr style="background:${idx % 2 === 0 ? '#FFFFFF' : '#FAF8F5'}; border-bottom:1px solid #E4E7EC;">
                  <td style="padding:3px 8px; font-weight:600; color:#667085; text-align:center; border:1px solid #E4E7EC;">${idx + 1}</td>
                  <td style="padding:3px 8px; font-weight:600; color:#1B2340; border:1px solid #E4E7EC;">${esc(g.title)}</td>
                  <td style="padding:3px 8px; text-align:center; font-weight:700; color:#9A4B13; border:1px solid #E4E7EC;">${g.items.length}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- Editorial Board Box -->
        <div style="background:#F4F6F8; border:1px solid #D0D5DD; border-radius:4px; padding:8px 12px; font-family:'Montserrat', sans-serif; font-size:9.5px; color:#344054;">
          <strong style="color:#18224B; text-transform:uppercase;">Editorial Board:</strong>
          ${
            Array.isArray(settings.editorialBoard) && settings.editorialBoard.length > 0
              ? settings.editorialBoard
                  .map((m) => `<strong>${esc(m.name)}</strong>${m.role ? ` (${esc(m.role)})` : ''}`)
                  .join(' &bull; ')
              : `Chief Editor: <strong>${esc(principalName)}</strong> (Principal) &bull; Editor: <strong>Dr. C. Kavitha</strong> (Dean, Academics) &bull; Associate Editors: <strong>Dr. Ambika R</strong>, <strong>Dr. G. S. Anitha</strong>, <strong>Dr. Arun Kumar B R</strong> &bull; Student Coordinators`
          }
        </div>
      </div>
    `;
  }

  static renderBackCoverPage(settings) {
    if (settings.backCoverMode === 'full-page' && settings.backCoverImageUrl) {
      return `
        <div class="page" style="padding:0; overflow:hidden;">
          <img src="${esc(photoSrc(settings.backCoverImageUrl))}" alt="Newsletter Back Cover" style="width:100%; height:297mm; object-fit:cover; display:block;" />
        </div>
      `;
    }

    const campusBack =
      settings.backCoverMode === 'custom-photo' && settings.backCoverImageUrl
        ? photoSrc(settings.backCoverImageUrl)
        : BACKCOVER_PHOTO_DATA_URL;
    const logoSrc = BMS_LOGO_DATA_URL;
    const address = settings.address || 'Post Box No. 6443, Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru – 560 119';
    const phone = settings.phone || '080 - 68730444';
    const email = settings.email || 'principal@bmsit.in';
    const website = settings.website || 'www.bmsit.ac.in';

    return `
      <div class="page" style="display:flex; flex-direction:column; justify-content:space-between; padding:12mm 14mm 10mm; background:#FAF8F5;">
        <!-- Top Institutional Brand Banner -->
        <div style="text-align:center; border-bottom:2px solid #1B2340; padding-bottom:10px;">
          <div style="display:flex; align-items:center; justify-content:center; gap:12px;">
            <img src="${logoSrc}" alt="BMS Crest" style="width:55px; height:auto; object-fit:contain;" />
            <div style="text-align:center;">
              <h2 style="font-family:'Cinzel', serif; font-size:20px; font-weight:800; color:#18224B; margin:0;">
                BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT
              </h2>
              <p style="font-family:'Montserrat', sans-serif; font-size:10px; font-weight:600; color:#8F6317; margin:2px 0 0; text-transform:uppercase;">
                An Autonomous Institute Under VTU, Accredited by NBA and NAAC
              </p>
            </div>
          </div>
        </div>

        <!-- Full Campus Aerial View -->
        <div style="flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center; margin:16px 0;">
          <div style="width:100%; border:2px solid #C9962C; border-radius:8px; overflow:hidden; box-shadow:0 4px 15px rgba(0,0,0,0.12);">
            <img src="${campusBack}" alt="BMSIT Campus Aerial" style="width:100%; height:450px; object-fit:cover; display:block;" />
          </div>
        </div>

        <!-- Contact Details and QR Code Box -->
        <div style="background:#ffffff; border:1px solid #E4E7EC; border-radius:6px; padding:12px 18px; display:flex; justify-content:space-between; align-items:center; gap:20px; box-shadow:0 2px 6px rgba(0,0,0,0.05);">
          <div style="flex:1; font-family:'Montserrat', sans-serif; font-size:10px; color:#344054; line-height:1.6;">
            <h4 style="font-size:11px; font-weight:700; color:#18224B; margin:0 0 4px; text-transform:uppercase;">
              Contact & Connect
            </h4>
            <p style="margin:0;">${esc(address)}</p>
            <p style="margin:2px 0 0;">
              <strong>Phone:</strong> ${esc(phone)} &nbsp;|&nbsp;
              <strong>Email:</strong> <a href="mailto:${esc(email)}" style="color:#18224B; text-decoration:none;">${esc(email)}</a>
            </p>
            <p style="margin:2px 0 0;">
              <strong>Website:</strong> <a href="https://${esc(website)}" target="_blank" style="color:#8F6317; font-weight:600; text-decoration:none;">${esc(website)}</a>
            </p>
            <p style="margin:4px 0 0; font-size:9.5px; color:#667085;">
              Follow us: <strong>@bmsit_m</strong> (LinkedIn &bull; YouTube &bull; Instagram &bull; Facebook &bull; X)
            </p>
          </div>
          <div style="text-align:center; padding-left:14px; border-left:1px solid #E4E7EC;">
            <div style="width:75px; height:75px; background:#18224B; border-radius:4px; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#ffffff; font-family:'Montserrat', sans-serif; font-size:9px; font-weight:700; padding:4px;">
              <div style="font-size:24px; line-height:1; margin-bottom:2px;">&#9638;</div>
              <span>SCAN ME</span>
            </div>
            <p style="font-family:'Montserrat', sans-serif; font-size:8px; color:#667085; margin:3px 0 0;">bmsit.ac.in</p>
          </div>
        </div>

        <!-- Back Footer -->
        <div style="text-align:center; font-family:'Montserrat', sans-serif; font-size:9.5px; color:#667085; margin-top:8px;">
          Published by BMS Institute of Technology and Management &bull; All Rights Reserved
        </div>
      </div>
    `;
  }

  static renderMasthead(settings) {
    return this.renderEditorialAndTOCPage(settings, []);
  }

  static renderCategorySection(label, items) {
    return `
      <div class="section-banner">${esc(label)}</div>
      ${items.map((item, idx) => this.renderGenericItem(item, idx + 1)).join('')}
    `;
  }

  static renderAchievementsSection(achievements) {
    return `
      <div class="section-banner">Faculty Achievements</div>
      ${achievements.map((a, idx) => this.renderGenericItem({
        title: a.title || 'Faculty Achievement',
        description: `${a.submittedBy ? `${a.submittedBy.firstName} ${a.submittedBy.lastName}, ` : ''}${a.department?.name || ''} - ${a.description}${a.awardingBody ? ` (${a.awardingBody})` : ''}`
      }, idx + 1)).join('')}
    `;
  }

  static renderNptelHTML(nptelCourses) {
    return `
      <div class="section-banner">NPTEL Courses Completed</div>
      ${nptelCourses.map((c, idx) => this.renderGenericItem({
        title: `NPTEL: ${c.courseName}`,
        description: `${c.faculty ? `${c.faculty.firstName} ${c.faculty.lastName}, ` : ''}${c.department?.name || ''} completed ${c.platform || 'NPTEL'} course (${c.duration || ''})${c.score ? ` with a score of ${c.score}` : ''}.`
      }, idx + 1)).join('')}
    `;
  }

  static renderPublicationsHTML(publications) {
    return `
      <div class="section-banner">International Journal / Conference / Book Publications</div>
      ${publications.map((p, idx) => this.renderPublicationItem(p, idx + 1)).join('')}
    `;
  }

  static renderPatentsHTML(patents) {
    return `
      <div class="section-banner">Patents Published / Granted</div>
      ${patents.map((p, idx) => this.renderPatentItem(p, idx + 1)).join('')}
    `;
  }

  static renderFooter(settings) {
    return this.renderBackCoverPage(settings);
  }

  static async getAllNewsletters(page = 1, limit = 10, filters = {}) {
    try {
      const skip = (page - 1) * limit;
      const query = {};
      if (filters.status) query.status = filters.status;
      if (filters.createdBy) query.createdBy = filters.createdBy;
      if (filters.department) query.department = filters.department;
      if (filters.$or) query.$or = filters.$or;
      if (filters.department) query.department = filters.department;

      const [newsletters, total] = await Promise.all([
        Newsletter.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('createdBy', 'firstName lastName')
          .populate('department', 'name')
          .populate('sourceReport', 'name'),
        Newsletter.countDocuments(query),
      ]);

      return {
        newsletters,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalCount: total,
        },
      };
    } catch (error) {
      logger.error('Get newsletters error:', error.message);
      throw error;
    }
  }

  static async getNewsletterById(id) {
    try {
      const newsletter = await Newsletter.findById(id)
        .populate('createdBy', 'firstName lastName email')
        .populate('publishedBy', 'firstName lastName email')
        .populate('department', 'name')
        .populate('sourceReport', 'name curatedItems summary')
        .populate('includedEvents.eventId', 'eventName eventDate');

      if (!newsletter) {
        throw new Error('Newsletter not found');
      }

      return newsletter;
    } catch (error) {
      logger.error('Get newsletter error:', error.message);
      throw error;
    }
  }

  static async scheduleNewsletter(id, scheduledFor) {
    try {
      const when = new Date(scheduledFor);
      if (Number.isNaN(when.getTime())) throw new Error('Invalid schedule date');
      if (when.getTime() <= Date.now()) throw new Error('Choose a date and time in the future');

      // Only drafts (or an already scheduled one being re-timed) can be scheduled.
      const newsletter = await Newsletter.findOneAndUpdate(
        { _id: id, status: { $in: ['DRAFT', 'SCHEDULED'] } },
        { status: 'SCHEDULED', scheduledFor: when },
        { new: true }
      );
      if (!newsletter) {
        const exists = await Newsletter.exists({ _id: id });
        throw new Error(exists ? 'Only draft or scheduled newsletters can be scheduled' : 'Newsletter not found');
      }

      logger.info(`Newsletter scheduled: ${id} for ${when.toISOString()}`);

      return newsletter;
    } catch (error) {
      logger.error('Schedule newsletter error:', error.message);
      throw error;
    }
  }

  static async publishNewsletter(id, publishedBy) {
    try {
      const current = await Newsletter.findById(id).select('status');
      if (!current) throw new Error('Newsletter not found');
      const previousStatus = current.status;

      // Atomic claim: only one caller can move DRAFT/SCHEDULED to PUBLISHED,
      // so a double click or the scheduler racing a manual publish can't
      // send the same newsletter twice.
      const newsletter = await Newsletter.findOneAndUpdate(
        { _id: id, status: { $in: ['DRAFT', 'SCHEDULED'] } },
        { status: 'PUBLISHED', publishedAt: new Date(), publishedBy },
        { new: true }
      );
      if (!newsletter) throw new Error('This newsletter is already published or cannot be published');

      try {
        const deliveryResult = await EmailService.sendNewsletterToRecipients(newsletter);
        newsletter.deliveryStats.totalSent = deliveryResult.totalSent;
        newsletter.deliveryStats.delivered = deliveryResult.delivered;
        newsletter.deliveryStats.bounced = deliveryResult.bounced;
        await newsletter.save();
        await this.markSourceActivitiesPublished(newsletter);
      } catch (sendError) {
        // Sending failed: put it back so it is not wrongly shown as published.
        // A failed scheduled send goes back to DRAFT so the scheduler does not
        // retry it forever every 5 minutes.
        await Newsletter.updateOne(
          { _id: id },
          {
            status: publishedBy ? previousStatus : 'DRAFT',
            $unset: { publishedAt: '', publishedBy: '', ...(publishedBy ? {} : { scheduledFor: '' }) },
          }
        );
        throw sendError;
      }

      logger.info(`Newsletter published: ${id}`);

      return newsletter;
    } catch (error) {
      logger.error('Publish newsletter error:', error.message);
      throw error;
    }
  }

  /**
   * Resolves the exact active users who will be emailed when this newsletter
   * is published, along with department/cluster/role details for pre-publish confirmation.
   */
  static async getNewsletterRecipientsPreview(newsletter) {
    const query = buildNewsletterRecipientQuery(newsletter);
    const users = await User.find(query)
      .select('email firstName lastName role roles department clusters designation employeeId')
      .populate('department', 'name code')
      .sort({ role: 1, firstName: 1, lastName: 1, email: 1 })
      .lean();

    const roleBreakdown = {};
    const recipients = users.map((user) => {
      const primaryRole = user.role || (Array.isArray(user.roles) && user.roles[0]) || 'FACULTY';
      roleBreakdown[primaryRole] = (roleBreakdown[primaryRole] || 0) + 1;
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email;
      return {
        _id: user._id,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        fullName,
        email: user.email,
        role: primaryRole,
        roles: Array.isArray(user.roles) && user.roles.length > 0 ? user.roles : [primaryRole],
        departmentName: user.department?.name || 'Institute / All Departments',
        departmentCode: user.department?.code || '',
        clusters: Array.isArray(user.clusters) ? user.clusters : [],
        designation: user.designation || '',
        employeeId: user.employeeId || '',
      };
    });

    return {
      totalCount: recipients.length,
      roleBreakdown,
      targetRoles: newsletter.recipients?.roles || [],
      scope: newsletter.department?.name || 'College-wide (All Faculty, Coordinators & Admin)',
      recipients,
    };
  }

  static async markSourceActivitiesPublished(newsletter) {
    try {
      const eventIds = new Set(
        (newsletter.includedEvents || []).map((e) => String(e.eventId)).filter((id) => mongoose.Types.ObjectId.isValid(id))
      );
      const pubIds = new Set(
        (newsletter.includedPublications || []).map((p) => String(p.publicationId)).filter((id) => mongoose.Types.ObjectId.isValid(id))
      );
      const patentIds = new Set();
      const achievementIds = new Set();
      const nptelIds = new Set();

      if (newsletter.sourceReport) {
        const report = await Report.findById(newsletter.sourceReport).select('curatedItems').lean();
        const items = Array.isArray(report?.curatedItems) ? report.curatedItems : [];
        items.forEach((it) => {
          const rawId = String(it.id || it._id || '');
          if (!mongoose.Types.ObjectId.isValid(rawId)) return;
          const model = it.sourceModel || '';
          const type = it.type || '';
          if (model === 'Publication' || type === 'PUBLICATION') pubIds.add(rawId);
          else if (model === 'Patent' || type === 'PATENT') patentIds.add(rawId);
          else if (model === 'FacultyAchievement' || type === 'ACHIEVEMENT') achievementIds.add(rawId);
          else if (model === 'NptelCourse' || type === 'NPTEL') nptelIds.add(rawId);
          else eventIds.add(rawId);
        });
      }

      const publishedAt = newsletter.publishedAt || new Date();
      const ops = [];
      if (eventIds.size > 0) {
        ops.push(
          Event.updateMany(
            { _id: { $in: [...eventIds] } },
            { $set: { status: 'PUBLISHED', publishedIn: newsletter._id, publishedAt } }
          )
        );
      }
      if (pubIds.size > 0) {
        ops.push(
          Publication.updateMany(
            { _id: { $in: [...pubIds] } },
            { $set: { status: 'PUBLISHED', publishedIn: newsletter._id } }
          )
        );
      }
      if (patentIds.size > 0) {
        ops.push(
          Patent.updateMany(
            { _id: { $in: [...patentIds] } },
            { $set: { status: 'PUBLISHED', publishedIn: newsletter._id } }
          )
        );
      }
      if (achievementIds.size > 0) {
        ops.push(
          FacultyAchievement.updateMany(
            { _id: { $in: [...achievementIds] } },
            { $set: { status: 'PUBLISHED', publishedIn: newsletter._id } }
          )
        );
      }
      if (nptelIds.size > 0) {
        ops.push(
          NptelCourse.updateMany(
            { _id: { $in: [...nptelIds] } },
            { $set: { publishedIn: newsletter._id } }
          )
        );
      }
      if (ops.length > 0) await Promise.all(ops);
    } catch (err) {
      logger.error(`Failed marking source activities published for newsletter ${newsletter._id}: ${err.message}`);
    }
  }

  static async deleteNewsletter(id) {
    try {
      const newsletter = await Newsletter.findById(id).select('status');
      if (!newsletter) throw new Error('Newsletter not found');

      await Newsletter.deleteOne({ _id: id });

      if (newsletter.status === 'DRAFT') {
        await Settings.updateOne({ currentIssue: { $gt: 1 } }, { $inc: { currentIssue: -1 } });
      }

      return { message: 'Newsletter deleted successfully' };
    } catch (error) {
      logger.error('Delete newsletter error:', error.message);
      throw error;
    }
  }
}

NewsletterService.MOMENTUM_SECTIONS = MOMENTUM_SECTIONS;

module.exports = NewsletterService;