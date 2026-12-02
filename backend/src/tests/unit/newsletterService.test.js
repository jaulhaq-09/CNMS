jest.mock('../../services/emailService', () => ({}));

const User = require('../../models/User');
const NewsletterService = require('../../services/newsletterService');
const { buildNewsletterRecipientQuery } = require('../../utils/newsletterRecipients');

describe('generateConsolidatedNewsletterHTML', () => {
  it('renders monthly report activities in wizard section order', () => {
    const html = NewsletterService.generateConsolidatedNewsletterHTML({
      settings: {},
      report: { name: 'Monthly Report' },
      curatedItems: [
        { type: 'EVENT', category: 'STUDENT_ACHIEVEMENT', title: 'Student achievement' },
        { type: 'EVENT', category: 'MOU', title: 'Memorandum of Understanding' },
      ],
      startDate: '2026-11-01',
      endDate: '2026-11-30',
    });

    expect(html.indexOf('Memorandum of Understanding')).toBeLessThan(
      html.indexOf('Student achievement')
    );
  });
});

describe('buildNewsletterRecipientQuery & getNewsletterRecipientsPreview', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('builds active user query with roles and departments filters', () => {
    expect(
      buildNewsletterRecipientQuery({
        recipients: {
          roles: ['FACULTY', 'COORDINATOR'],
          departments: ['dept-1'],
        },
      })
    ).toEqual({
      isActive: true,
      $or: [
        { role: { $in: ['FACULTY', 'COORDINATOR'] } },
        { roles: { $in: ['FACULTY', 'COORDINATOR'] } },
      ],
      department: { $in: ['dept-1'] },
    });
  });

  it('returns totalCount, roleBreakdown, and formatted user details', async () => {
    const leanMock = jest.fn().mockResolvedValue([
      {
        _id: 'u1',
        firstName: 'Asha',
        lastName: 'Rao',
        email: 'asha@bmsit.in',
        role: 'FACULTY',
        roles: ['FACULTY'],
        department: { name: 'Computer Science & Engineering', code: 'CSE' },
        clusters: ['cluster-4'],
        designation: 'Assistant Professor',
        employeeId: 'EMP101',
      },
      {
        _id: 'u2',
        firstName: 'System',
        lastName: 'Admin',
        email: 'admin@cnms.edu',
        role: 'SUPER_ADMIN',
        roles: ['SUPER_ADMIN'],
        department: null,
        clusters: [],
      },
    ]);
    const chain = {
      select: jest.fn().mockReturnThis(),
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      lean: leanMock,
    };
    jest.spyOn(User, 'find').mockReturnValue(chain);

    const preview = await NewsletterService.getNewsletterRecipientsPreview({
      recipients: { roles: ['FACULTY', 'COORDINATOR', 'SUPER_ADMIN'], departments: [] },
    });

    expect(preview.totalCount).toBe(2);
    expect(preview.roleBreakdown).toEqual({ FACULTY: 1, SUPER_ADMIN: 1 });
    expect(preview.recipients[0]).toMatchObject({
      fullName: 'Asha Rao',
      email: 'asha@bmsit.in',
      role: 'FACULTY',
      departmentName: 'Computer Science & Engineering',
      departmentCode: 'CSE',
      clusters: ['cluster-4'],
      designation: 'Assistant Professor',
      employeeId: 'EMP101',
    });
  });
});
