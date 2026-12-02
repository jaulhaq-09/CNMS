const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const ReportService = require('../services/reportService');
const EmailService = require('../services/emailService');
const SettingsService = require('../services/settingsService');
const Event = require('../models/Event');
const Publication = require('../models/Publication');
const Patent = require('../models/Patent');
const FacultyAchievement = require('../models/FacultyAchievement');
const NptelCourse = require('../models/NptelCourse');
const Report = require('../models/Report');
const Newsletter = require('../models/Newsletter');
const User = require('../models/User');
const NewsletterService = require('../services/newsletterService');
const authorize = require('../middleware/authorize');

const FORMAT_META = {
  PDF: { ext: 'pdf', mime: 'application/pdf' },
  EXCEL: { ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  CSV: { ext: 'csv', mime: 'text/csv' },
};
const authenticate = require('../middleware/authenticate');
const logger = require('../utils/logger');
const { validateCreateReport } = require('../middleware/validation');


const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_RECIPIENTS = 20;

// Checks a schedule request and returns a cleaned copy, so a bad value can
// never be stored (a missing dayOfMonth, for instance, silently stops a
// monthly report from ever running).
function validateSchedule(body = {}) {
  const { frequency, time } = body;

  if (!FREQUENCIES.includes(frequency)) {
    return { error: 'Choose a valid frequency.' };
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || ''))) {
    return { error: 'Time must be in HH:MM format.' };
  }

  let dayOfWeek;
  let dayOfMonth;

  if (frequency === 'WEEKLY') {
    dayOfWeek = Number(body.dayOfWeek);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return { error: 'Choose a day of the week.' };
    }
  }

  if (['MONTHLY', 'QUARTERLY', 'YEARLY'].includes(frequency)) {
    dayOfMonth = Number(body.dayOfMonth);
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 28) {
      return { error: 'Choose a day of the month between 1 and 28.' };
    }
  }

  const recipients = [
    ...new Set(
      (Array.isArray(body.recipients) ? body.recipients : []).map((e) => String(e).trim().toLowerCase())
    ),
  ];
  if (recipients.length === 0) return { error: 'Add at least one recipient.' };
  if (recipients.length > MAX_RECIPIENTS) {
    return { error: `You can add up to ${MAX_RECIPIENTS} recipients.` };
  }
  if (recipients.some((e) => !EMAIL_RE.test(e))) {
    return { error: 'One or more recipient emails are not valid.' };
  }

  return { value: { frequency, time, dayOfWeek, dayOfMonth, recipients } };
}

// Create report
router.post('/', authenticate, ...validateCreateReport, async (req, res) => {
  try {
    const { name, description, type, filters, columns, metrics, format, settings } = req.body;

    if (!name || !type) {
      return res.status(400).json({
        success: false,
        message: 'Name and type are required',
      });
    }

    const report = await ReportService.createReport(
      {
        name,
        description,
        type,
        filters,
        columns,
        metrics,
        format: format || 'PDF',
        settings,
      },
      req.user._id
    );

    res.status(201).json({
      success: true,
      message: 'Report created successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Create report error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all reports
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await ReportService.getAllReports(req.user._id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result.reports,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.error('Get reports error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get report
router.get('/:id', authenticate, async (req, res) => {
  try {
    const report = await ReportService.getReportById(req.params.id);

    if (report.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    logger.error('Get report error:', error.message);
    res.status(404).json({
      success: false,
      message: error.message,
    });
  }
});

// Update report
router.put('/:id', authenticate, async (req, res) => {
  try {
    const report = await ReportService.updateReport(req.params.id, req.body, req.user._id);

    res.json({
      success: true,
      message: 'Report updated successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Update report error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Delete report
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const result = await ReportService.deleteReport(req.params.id, req.user._id);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    logger.error('Delete report error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Generate report
router.post('/:id/generate', authenticate, async (req, res) => {
  try {
    const report = await ReportService.getReportById(req.params.id);

    if (report.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const data = await ReportService.generateReportData(report);

    if (report.format === 'EXCEL') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } else if (report.format === 'PDF') {
      res.setHeader('Content-Type', 'application/pdf');
    } else {
      res.setHeader('Content-Type', 'text/csv');
    }

    res.setHeader('Content-Disposition', `attachment; filename="${report.lastGenerated.fileName}"`);
    res.send(data);

    logger.info(`Report generated: ${report._id}`);
  } catch (error) {
    logger.error('Generate report error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Schedule report
router.post('/:id/schedule', authenticate, async (req, res) => {
  try {
    const { error: scheduleError, value: scheduleValue } = validateSchedule(req.body);
    if (scheduleError) {
      return res.status(400).json({ success: false, message: scheduleError });
    }
    const { frequency, dayOfWeek, dayOfMonth, time, recipients } = scheduleValue;

    const report = await ReportService.getReportById(req.params.id);

    if (report.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    report.scheduling = {
      enabled: true,
      frequency,
      dayOfWeek,
      dayOfMonth,
      time,
      recipients: recipients || [],
    };

    await report.save();

    res.json({
      success: true,
      message: 'Report scheduled successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Schedule report error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Email a one-off copy of the report to the person asking (never anyone else),
// so delivery can be tested without waiting for the schedule.
router.post('/:id/email-me', authenticate, async (req, res) => {
  try {
    const report = await ReportService.getReportById(req.params.id);

    if (report.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const data = await ReportService.generateReportData(report, { record: false });

    const meta = FORMAT_META[report.format] || FORMAT_META.PDF;
    const result = await EmailService.sendReportEmail([req.user.email], report, {
      data,
      filename: `${report.name}.${meta.ext}`,
      mime: meta.mime,
    });

    if (result.delivered === 0) {
      return res.status(502).json({
        success: false,
        message: 'The email could not be sent. Check the email settings on the server.',
      });
    }

    res.json({ success: true, message: `Test report sent to ${req.user.email}` });
  } catch (error) {
    logger.error('Email report error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});
// Unschedule report
router.post('/:id/unschedule', authenticate, async (req, res) => {
  try {
    const report = await ReportService.unscheduleReport(req.params.id, req.user._id);

    res.json({
      success: true,
      message: 'Report unscheduled successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Unschedule report error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// --- Coordinator: Get all approved activities to curate into a cluster report ---
router.get('/coordinator/approved-activities', authenticate, authorize('COORDINATOR', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { dateFrom, dateTo, cluster, department, includePending } = req.query;

    const query =
      includePending === 'true'
        ? { status: { $in: ['SUBMITTED', 'APPROVED'] } }
        : { status: 'APPROVED' };
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    const deptId = department || (req.user.role !== 'SUPER_ADMIN' ? (req.user.department?._id || req.user.department) : null);
    if (deptId) {
      query.department = deptId;
    }

    const userClusters = req.user.clusters || [];
    const targetCluster = cluster || (userClusters.length === 1 ? userClusters[0] : null);

    if (req.user.role === 'COORDINATOR') {
      if (targetCluster) {
        query.cluster = targetCluster;
      } else if (userClusters.length > 0) {
        query.cluster = { $in: userClusters };
      }
    } else if (cluster) {
      query.cluster = cluster;
    }

    const nptelQuery = {
      publishedIn: null,
      ...(deptId ? { department: deptId } : {}),
      ...(query.createdAt ? { createdAt: query.createdAt } : {}),
    };

    const [events, publications, patents, achievements, rawNptel] = await Promise.all([
      Event.find(query).populate('createdBy', 'firstName lastName email').populate('department', 'name code').sort({ date: -1, createdAt: -1 }),
      Publication.find(query).populate('submittedBy', 'firstName lastName email designation').populate('department', 'name code').sort({ createdAt: -1 }),
      Patent.find(query).populate('submittedBy', 'firstName lastName email designation').populate('department', 'name code').sort({ createdAt: -1 }),
      FacultyAchievement.find(query).populate('submittedBy', 'firstName lastName email').populate('department', 'name code').sort({ date: -1, createdAt: -1 }),
      NptelCourse.find(nptelQuery).populate('faculty', 'firstName lastName email clusters').populate('department', 'name code').sort({ createdAt: -1 }),
    ]);

    const nptel = rawNptel.filter((n) => {
      const facClusters = Array.isArray(n.faculty?.clusters) ? n.faculty.clusters : [];
      if (req.user.role === 'COORDINATOR') {
        if (targetCluster) return facClusters.length === 0 || facClusters.includes(targetCluster);
        if (userClusters.length > 0) return facClusters.length === 0 || facClusters.some((c) => userClusters.includes(c));
      } else if (cluster) {
        return facClusters.length === 0 || facClusters.includes(cluster);
      }
      return true;
    });

    const formatted = [];

    events.forEach((ev) => {
      formatted.push({
        id: ev._id.toString(),
        sourceModel: 'Event',
        type: 'EVENT',
        status: ev.status || 'APPROVED',
        category: ev.activityCategory || 'EVENTS_CONDUCTED',
        title: ev.eventName,
        eventName: ev.eventName,
        description: ev.description || '',
        descriptionAfter: ev.descriptionAfter || '',
        date: ev.eventDate || ev.createdAt,
        facultyName: ev.createdBy ? `${ev.createdBy.firstName} ${ev.createdBy.lastName}` : (ev.organizerName || 'Faculty'),
        facultyEmail: ev.createdBy?.email || '',
        department: ev.department?.name || '',
        cluster: ev.cluster || targetCluster || '',
        section: ev.section || '',
        photos: ev.photos || [],
        certificateUrl: null,
        included: true,
        coordinatorRemarks: '',
      });
    });

    publications.forEach((pub) => {
      formatted.push({
        id: pub._id.toString(),
        sourceModel: 'Publication',
        type: 'PUBLICATION',
        status: pub.status || 'APPROVED',
        category: 'PUBLICATION',
        title: pub.title,
        authors: pub.authors || [],
        publicationType: pub.publicationType || 'JOURNAL',
        publicationYear: pub.publicationYear,
        publicationDate: pub.publicationDate,
        journalOrConference: pub.venueName || pub.journalOrConference || '',
        venueName: pub.venueName || pub.journalOrConference || '',
        volume: pub.volume,
        issue: pub.issue,
        pages: pub.pages,
        issn: pub.issn,
        publisher: pub.publisher,
        editors: pub.editors,
        edition: pub.edition,
        isbn: pub.isbn,
        conferenceStartDate: pub.conferenceStartDate,
        conferenceEndDate: pub.conferenceEndDate,
        conferenceVenue: pub.conferenceVenue,
        indexing: pub.indexing || [],
        indexingQuartile: pub.indexingQuartile,
        doi: pub.doi,
        description: `${pub.venueName || pub.journalOrConference || ''}${pub.volume ? ` (Vol: ${pub.volume})` : ''} - DOI: ${pub.doi || 'N/A'}`.trim(),
        date: pub.publicationDate || pub.createdAt,
        facultyName: pub.submittedBy ? `${pub.submittedBy.firstName} ${pub.submittedBy.lastName}` : (pub.authors?.[0] || 'Faculty'),
        facultyEmail: pub.submittedBy?.email || '',
        designation: pub.submittedBy?.designation || '',
        department: pub.department?.name || '',
        departmentName: pub.department?.name || '',
        cluster: pub.cluster || targetCluster || '',
        photos: [],
        certificateUrl: pub.paperUrl || null,
        included: true,
        coordinatorRemarks: '',
      });
    });

    patents.forEach((pat) => {
      formatted.push({
        id: pat._id.toString(),
        sourceModel: 'Patent',
        type: 'PATENT',
        status: pat.status || 'APPROVED',
        category: 'PATENT',
        title: pat.title,
        patentNumber: pat.patentNumber,
        applicationNumber: pat.patentNumber,
        grantStatus: pat.grantStatus || 'APPLIED',
        patentStatus: pat.grantStatus || 'APPLIED',
        grantingAuthority: pat.grantingAuthority,
        filingDate: pat.filingDate,
        grantDate: pat.grantDate,
        inventors: pat.inventors || [],
        description: `${pat.grantingAuthority || ''}${pat.patentNumber ? ` - Patent No. ${pat.patentNumber}` : ''}`.trim(),
        date: pat.filingDate || pat.createdAt,
        facultyName: pat.submittedBy ? `${pat.submittedBy.firstName} ${pat.submittedBy.lastName}` : 'Faculty',
        facultyEmail: pat.submittedBy?.email || '',
        designation: pat.submittedBy?.designation || '',
        department: pat.department?.name || '',
        departmentName: pat.department?.name || '',
        cluster: pat.cluster || targetCluster || '',
        photos: [],
        certificateUrl: null,
        included: true,
        coordinatorRemarks: '',
      });
    });

    achievements.forEach((ach) => {
      formatted.push({
        id: ach._id.toString(),
        sourceModel: 'FacultyAchievement',
        type: 'ACHIEVEMENT',
        status: ach.status || 'APPROVED',
        category: ach.category === 'AWARD' ? 'FACULTY_AWARD' : (ach.category === 'GRANT' ? 'FACULTY_AWARD' : (ach.category || 'FACULTY_AWARD')),
        title: ach.title,
        description: ach.description || '',
        awardingBody: ach.awardingBody,
        amount: ach.amount,
        date: ach.achievementDate || ach.date || ach.createdAt,
        facultyName: ach.submittedBy ? `${ach.submittedBy.firstName} ${ach.submittedBy.lastName}` : 'Faculty',
        facultyEmail: ach.submittedBy?.email || '',
        department: ach.department?.name || '',
        cluster: ach.cluster || targetCluster || '',
        photos: ach.photos || [],
        certificateUrl: ach.certificateUrl || null,
        included: true,
        coordinatorRemarks: '',
      });
    });

    nptel.forEach((n) => {
      formatted.push({
        id: n._id.toString(),
        sourceModel: 'NptelCourse',
        type: 'NPTEL',
        status: n.status || 'APPROVED',
        category: 'Certification',
        title: `${n.platform || 'NPTEL'}: ${n.courseName}`,
        description: `Score: ${n.score ?? 'N/A'}% | Type: ${n.certificateType || 'Completed'}`,
        date: n.createdAt,
        facultyName: n.faculty ? `${n.faculty.firstName} ${n.faculty.lastName}` : 'Faculty',
        facultyEmail: n.faculty?.email || '',
        department: n.department?.name || '',
        cluster: (Array.isArray(n.faculty?.clusters) && n.faculty.clusters[0]) || targetCluster || '',
        photos: [],
        certificateUrl: n.certificateUrl || null,
        included: true,
        coordinatorRemarks: '',
      });
    });

    res.json({
      success: true,
      data: formatted,
      total: formatted.length,
    });
  } catch (error) {
    logger.error('Get approved activities error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

const isNilPlaceholderItem = (item = {}) => {
  const photos = Array.isArray(item.photos) ? item.photos.filter(Boolean) : [];
  if (photos.length > 0) return false;
  const desc = String(item.description || '').trim();
  const after = String(item.descriptionAfter || '').trim();
  if (after) return false;
  if (!desc) return true;
  return /^(nil|n\/a|na|none|-+)$/i.test(desc.replace(/\.+$/, '').trim());
};

const normalizeAndGroupCuratedItems = (rawItems = [], { excludeNil = false } = {}) => {
  const plainItems = (Array.isArray(rawItems) ? rawItems : [])
    .map((entry) => (entry && typeof entry.toObject === 'function' ? entry.toObject() : { ...(entry || {}) }))
    .filter((it) => it && it.included !== false)
    .filter((it) => !(excludeNil && isNilPlaceholderItem(it)));

  const grouped = NewsletterService.groupCuratedItems(plainItems);
  const sectionCounts = grouped.map((sec) => ({
    key: sec.key,
    title: sec.title,
    count: sec.items.length,
  }));

  const orderedItems = [];
  grouped.forEach((sec) => {
    sec.items.forEach((it) => {
      orderedItems.push({
        ...it,
        photos: Array.isArray(it.photos) ? it.photos : [],
        sectionKey: sec.key,
        sectionTitle: sec.title,
      });
    });
  });

  return { orderedItems, sectionCounts };
};

const computeItemsContentHash = (items = []) => {
  const canonical = (Array.isArray(items) ? items : [])
    .map((entry) => {
      const it = entry && typeof entry.toObject === 'function' ? entry.toObject() : entry || {};
      const photos = (Array.isArray(it.photos) ? it.photos : [])
        .map((p) => String(p?.url || p || '').trim())
        .filter(Boolean)
        .sort();
      return {
        id: String(it.id || it._id || ''),
        title: String(it.title || it.eventName || '').trim(),
        description: String(it.description || '').trim(),
        descriptionAfter: String(it.descriptionAfter || '').trim(),
        category: String(it.category || it.type || ''),
        coordinatorRemarks: String(it.coordinatorRemarks || '').trim(),
        photos,
      };
    })
    .sort((a, b) =>
      `${a.id}|${a.title}|${a.description}`.localeCompare(`${b.id}|${b.title}|${b.description}`)
    );

  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
};

const compareClustersNatural = (a = '', b = '') =>
  String(a || '').localeCompare(String(b || ''), undefined, { numeric: true, sensitivity: 'base' });

const resolveReportPeriodKey = async (explicitPeriod) => {
  if (explicitPeriod && String(explicitPeriod).trim()) return String(explicitPeriod).trim();
  try {
    const settings = await SettingsService.getSettings();
    if (settings?.monthYear && String(settings.monthYear).trim()) {
      return String(settings.monthYear).trim();
    }
  } catch {
    /* fallback below */
  }
  return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

const checkDuplicateAndPendingClusterReport = async ({
  cluster,
  periodKey,
  contentHash,
  excludeReportId = null,
}) => {
  const candidates = await Report.find({
    type: 'CLUSTER_REPORT',
    cluster,
    status: { $in: ['SUBMITTED_TO_ADMIN', 'CONSOLIDATED'] },
    ...(excludeReportId ? { _id: { $ne: excludeReportId } } : {}),
  }).sort({ forwardedAt: -1, createdAt: -1 });

  for (const existing of candidates) {
    const existingHash = existing.contentHash || computeItemsContentHash(existing.curatedItems || []);
    if (existingHash === contentHash) {
      return { duplicateReport: existing, pendingMatch: null };
    }
  }

  const pendingMatch =
    candidates.find(
      (r) =>
        r.status === 'SUBMITTED_TO_ADMIN' &&
        (r.periodKey ? r.periodKey === periodKey : String(r.name || '').includes(periodKey))
    ) || null;

  return { duplicateReport: null, pendingMatch };
};

// --- Coordinator: Consolidate Approved Faculty Submissions into Cluster Draft ---
router.post('/coordinator/consolidate', authenticate, authorize('COORDINATOR', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { reportId, name, cluster, department, curatedItems, coordinatorComments, excludeNil = true } = req.body;

    const rawItems = Array.isArray(curatedItems) ? curatedItems : [];
    const { orderedItems, sectionCounts } = normalizeAndGroupCuratedItems(rawItems, { excludeNil });

    if (orderedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid curated activities with content remain to consolidate.',
      });
    }

    const targetCluster = cluster || req.user.clusters?.[0] || 'Default';
    const periodKey = await resolveReportPeriodKey();
    const contentHash = computeItemsContentHash(orderedItems);
    const reportName =
      name ||
      `Cluster Report - ${targetCluster} (${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})`;

    const { duplicateReport } = await checkDuplicateAndPendingClusterReport({
      cluster: targetCluster,
      periodKey,
      contentHash,
      excludeReportId: reportId || null,
    });
    if (duplicateReport) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_REPORT',
        message: 'This exact cluster data has already been forwarded to Admin — no new changes detected.',
      });
    }

    let report = null;
    if (reportId) {
      report = await Report.findOne({
        _id: reportId,
        type: 'CLUSTER_REPORT',
        status: 'DRAFT',
        ...(req.user.role === 'SUPER_ADMIN' ? {} : { owner: req.user._id }),
      });
    }

    if (report) {
      report.name = reportName;
      report.cluster = targetCluster;
      report.periodKey = periodKey;
      report.contentHash = contentHash;
      report.department = department || req.user.department?._id || req.user.department || report.department;
      report.coordinatorComments = coordinatorComments ?? report.coordinatorComments ?? '';
      report.curatedItems = orderedItems;
      report.summary = {
        totalApproved: rawItems.length,
        totalIncluded: orderedItems.length,
        sectionCounts,
        consolidatedByCoordinatorAt: new Date(),
      };
    } else {
      report = new Report({
        name: reportName,
        type: 'CLUSTER_REPORT',
        status: 'DRAFT',
        cluster: targetCluster,
        periodKey,
        contentHash,
        department: department || req.user.department?._id || req.user.department || undefined,
        forwardedBy: req.user._id,
        coordinatorComments: coordinatorComments || '',
        curatedItems: orderedItems,
        summary: {
          totalApproved: rawItems.length,
          totalIncluded: orderedItems.length,
          sectionCounts,
          consolidatedByCoordinatorAt: new Date(),
        },
        owner: req.user._id,
      });
    }

    await report.save();
    await report.populate('forwardedBy', 'firstName lastName email');
    await report.populate('department', 'name code');

    logger.info(`Cluster report consolidated by ${req.user.email} (Report ID: ${report._id})`);

    res.status(reportId ? 200 : 201).json({
      success: true,
      message: 'Cluster report consolidated successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Consolidate cluster report error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// --- Coordinator: Forward Consolidated Cluster Report by ID to Admin ---
router.post('/coordinator/:id/forward', authenticate, authorize('COORDINATOR', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const query = {
      _id: req.params.id,
      type: 'CLUSTER_REPORT',
      ...(req.user.role === 'SUPER_ADMIN' ? {} : { owner: req.user._id }),
    };
    const report = await Report.findOne(query);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Consolidated cluster report not found.' });
    }
    if (report.status === 'CONSOLIDATED') {
      return res.status(400).json({ success: false, message: 'This report has already been consolidated by Admin.' });
    }

    const { name, coordinatorComments } = req.body || {};
    const targetCluster = report.cluster || req.user.clusters?.[0] || 'Default';
    const periodKey = report.periodKey || (await resolveReportPeriodKey());
    const contentHash = report.contentHash || computeItemsContentHash(report.curatedItems || []);

    const { duplicateReport, pendingMatch } = await checkDuplicateAndPendingClusterReport({
      cluster: targetCluster,
      periodKey,
      contentHash,
      excludeReportId: report._id,
    });
    if (duplicateReport) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_REPORT',
        message: 'This exact cluster report has already been forwarded to Admin — no new changes detected.',
      });
    }

    if (pendingMatch) {
      if (name && String(name).trim()) pendingMatch.name = String(name).trim();
      else if (report.name) pendingMatch.name = report.name;
      if (coordinatorComments !== undefined) pendingMatch.coordinatorComments = coordinatorComments;
      else pendingMatch.coordinatorComments = report.coordinatorComments || pendingMatch.coordinatorComments;
      pendingMatch.curatedItems = report.curatedItems;
      pendingMatch.summary = report.summary;
      pendingMatch.periodKey = periodKey;
      pendingMatch.contentHash = contentHash;
      pendingMatch.forwardedBy = req.user._id;
      pendingMatch.forwardedAt = new Date();

      await pendingMatch.save();
      if (String(pendingMatch._id) !== String(report._id)) {
        await Report.findByIdAndDelete(report._id);
      }
      await pendingMatch.populate('forwardedBy', 'firstName lastName email');
      await pendingMatch.populate('department', 'name code');

      logger.info(`Updated existing pending report ${pendingMatch._id} for ${targetCluster} by ${req.user.email}`);
      return res.json({
        success: true,
        updatedExisting: true,
        message: 'Updated the existing pending report in Admin with your latest changes.',
        data: pendingMatch,
      });
    }

    if (name && String(name).trim()) report.name = String(name).trim();
    if (coordinatorComments !== undefined) report.coordinatorComments = coordinatorComments;

    report.periodKey = periodKey;
    report.contentHash = contentHash;
    report.status = 'SUBMITTED_TO_ADMIN';
    report.forwardedBy = req.user._id;
    report.forwardedAt = new Date();

    await report.save();
    await report.populate('forwardedBy', 'firstName lastName email');
    await report.populate('department', 'name code');

    logger.info(`Consolidated cluster report forwarded to Admin by ${req.user.email} (Report ID: ${report._id})`);

    res.json({
      success: true,
      message: 'Consolidated cluster report forwarded to Admin successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Forward consolidated report error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// --- Coordinator: Forward Curated Cluster Report to Admin ---
router.post('/coordinator/forward', authenticate, authorize('COORDINATOR', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { name, cluster, department, curatedItems, coordinatorComments, excludeNil = true } = req.body;

    const items = Array.isArray(curatedItems) ? curatedItems : [];
    const { orderedItems, sectionCounts } = normalizeAndGroupCuratedItems(items, { excludeNil });

    if (orderedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid curated activities with content remain to forward.',
      });
    }

    const targetCluster = cluster || req.user.clusters?.[0] || '';
    const periodKey = await resolveReportPeriodKey();
    const contentHash = computeItemsContentHash(orderedItems);
    const reportName =
      name ||
      `Cluster Report - ${targetCluster || 'Default'} (${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})`;

    const { duplicateReport, pendingMatch } = await checkDuplicateAndPendingClusterReport({
      cluster: targetCluster,
      periodKey,
      contentHash,
    });
    if (duplicateReport) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_REPORT',
        message: 'This exact cluster report has already been forwarded to Admin — no new changes detected.',
      });
    }

    if (pendingMatch) {
      pendingMatch.name = reportName;
      pendingMatch.coordinatorComments = coordinatorComments || '';
      pendingMatch.curatedItems = orderedItems;
      pendingMatch.periodKey = periodKey;
      pendingMatch.contentHash = contentHash;
      pendingMatch.forwardedBy = req.user._id;
      pendingMatch.forwardedAt = new Date();
      pendingMatch.summary = {
        totalApproved: items.length,
        totalIncluded: orderedItems.length,
        sectionCounts,
      };
      await pendingMatch.save();
      await pendingMatch.populate('forwardedBy', 'firstName lastName email');
      await pendingMatch.populate('department', 'name code');

      return res.json({
        success: true,
        updatedExisting: true,
        message: 'Updated the existing pending report in Admin with your latest changes.',
        data: pendingMatch,
      });
    }

    const report = new Report({
      name: reportName,
      type: 'CLUSTER_REPORT',
      status: 'SUBMITTED_TO_ADMIN',
      cluster: targetCluster,
      periodKey,
      contentHash,
      department: department || req.user.department?._id || req.user.department || undefined,
      forwardedBy: req.user._id,
      forwardedAt: new Date(),
      coordinatorComments: coordinatorComments || '',
      curatedItems: orderedItems,
      summary: {
        totalApproved: items.length,
        totalIncluded: orderedItems.length,
        sectionCounts,
      },
      owner: req.user._id,
    });

    await report.save();
    await report.populate('forwardedBy', 'firstName lastName email');
    await report.populate('department', 'name code');

    logger.info(`Cluster report forwarded to Admin by ${req.user.email} (Report ID: ${report._id})`);

    res.status(201).json({
      success: true,
      message: 'Report forwarded to Admin successfully',
      data: report,
    });
  } catch (error) {
    logger.error('Forward cluster report error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// --- Admin: Get all Coordinator Forwarded Reports (sorted by cluster, then newest first) ---
router.get('/admin/coordinator-reports', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const reports = await Report.find({
      type: 'CLUSTER_REPORT',
      status: { $in: ['SUBMITTED_TO_ADMIN', 'CONSOLIDATED'] },
    })
      .populate('forwardedBy', 'firstName lastName email')
      .populate('department', 'name code')
      .populate('consolidatedReportId', 'name summary')
      .sort({ forwardedAt: -1, createdAt: -1 });

    reports.sort((a, b) => {
      const clusterCmp = compareClustersNatural(a.cluster || '', b.cluster || '');
      if (clusterCmp !== 0) return clusterCmp;
      return new Date(b.forwardedAt || b.createdAt) - new Date(a.forwardedAt || a.createdAt);
    });

    res.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    logger.error('Get coordinator reports error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- Admin: Delete a Coordinator Forwarded Report ---
router.delete('/admin/coordinator-reports/:id', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, type: 'CLUSTER_REPORT' });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Coordinator report not found.' });
    }

    await Report.updateMany(
      { type: 'INSTITUTIONAL_REPORT' },
      { $pull: { sourceReportIds: report._id } }
    );
    await Report.findByIdAndDelete(report._id);
    logger.info(`Admin ${req.user.email} deleted coordinator report ${report._id}`);

    res.json({
      success: true,
      message: 'Coordinator report deleted successfully.',
    });
  } catch (error) {
    logger.error('Delete coordinator report error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// --- Admin: Get all Final Institutional Master Reports ---
router.get('/admin/master-reports', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const masterReports = await Report.find({ type: 'INSTITUTIONAL_REPORT' })
      .populate('owner', 'firstName lastName email')
      .populate('sourceReportIds', 'name cluster department forwardedBy')
      .sort({ createdAt: -1 })
      .lean();

    const masterIds = masterReports.map((r) => r._id);
    const newsletters = await Newsletter.find({ sourceReport: { $in: masterIds } })
      .select('sourceReport status name')
      .lean();
    const newsletterByReport = new Map(newsletters.map((n) => [String(n.sourceReport), n]));

    const enriched = masterReports.map((r) => ({
      ...r,
      newsletter: newsletterByReport.get(String(r._id)) || null,
    }));

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    logger.error('Get master reports error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- Admin: Delete a Master Consolidated Report (resets source reports back to Submitted) ---
router.delete('/admin/master-reports/:id', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, type: 'INSTITUTIONAL_REPORT' });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Master report not found.' });
    }

    await Report.updateMany(
      { consolidatedReportId: report._id },
      { $set: { status: 'SUBMITTED_TO_ADMIN' }, $unset: { consolidatedReportId: '' } }
    );
    await Report.findByIdAndDelete(report._id);

    logger.info(`Admin ${req.user.email} deleted Master Report ${report._id}`);
    res.json({
      success: true,
      message: 'Master consolidated report deleted successfully.',
    });
  } catch (error) {
    logger.error('Delete master report error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// --- Admin: Consolidate multiple coordinator reports into a final institutional report ---
router.post('/admin/consolidate', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const { name, description, reportIds, adminNotes, excludeNil = true } = req.body;

    if (!Array.isArray(reportIds) || reportIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one coordinator report to consolidate.' });
    }

    const sourceReports = await Report.find({ _id: { $in: reportIds }, type: 'CLUSTER_REPORT' })
      .populate('forwardedBy', 'firstName lastName email')
      .populate('department', 'name code');

    if (sourceReports.length === 0) {
      return res.status(404).json({ success: false, message: 'No matching coordinator reports found.' });
    }

    sourceReports.sort((a, b) => compareClustersNatural(a.cluster || '', b.cluster || ''));

    // Collect curated items from all selected coordinator reports and place them into matching BMSIT sections
    const rawCombined = [];
    sourceReports.forEach((sr) => {
      const items = Array.isArray(sr.curatedItems) ? sr.curatedItems : [];
      items.forEach((raw) => {
        const item = raw && typeof raw.toObject === 'function' ? raw.toObject() : { ...(raw || {}) };
        rawCombined.push({
          ...item,
          sourceReportId: sr._id,
          cluster: sr.cluster || item.cluster || 'Cluster',
          clusterName: sr.cluster || 'General',
          departmentName: sr.department?.name || item.departmentName || '',
          coordinatorName: sr.forwardedBy ? `${sr.forwardedBy.firstName} ${sr.forwardedBy.lastName}` : '',
        });
      });
    });

    const { orderedItems, sectionCounts } = normalizeAndGroupCuratedItems(rawCombined, { excludeNil });

    if (orderedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid activities remained across the selected coordinator reports.',
      });
    }

    const masterReport = new Report({
      name: name || `Institutional Newsletter Report - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
      description: description || `Consolidated from ${sourceReports.length} coordinator reports. ${adminNotes || ''}`.trim(),
      type: 'INSTITUTIONAL_REPORT',
      status: 'CONSOLIDATED',
      owner: req.user._id,
      sourceReportIds: reportIds,
      curatedItems: orderedItems,
      summary: {
        totalCoordinators: sourceReports.length,
        totalItems: orderedItems.length,
        sectionCounts,
        consolidatedAt: new Date(),
      },
    });

    await masterReport.save();

    // Mark sources as CONSOLIDATED
    await Report.updateMany(
      { _id: { $in: reportIds } },
      { $set: { status: 'CONSOLIDATED', consolidatedReportId: masterReport._id } }
    );

    logger.info(`Admin ${req.user.email} consolidated ${sourceReports.length} reports into Master Report ${masterReport._id}`);

    res.status(201).json({
      success: true,
      message: 'Master institutional report created successfully',
      data: masterReport,
    });
  } catch (error) {
    logger.error('Consolidate reports error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
