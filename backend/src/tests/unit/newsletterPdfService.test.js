jest.mock('../../services/sendgridService', () => ({
  send: jest.fn().mockResolvedValue(true),
}));

const Report = require('../../models/Report');
const User = require('../../models/User');
const SettingsService = require('../../services/settingsService');
const sendgridService = require('../../services/sendgridService');
const { NewsletterPdfService } = require('../../services/newsletterPdfService');
const EmailService = require('../../services/emailService');

describe('NewsletterPdfService & Newsletter email format', () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('generates a valid multi-page PDF buffer with cover, editorial, content, and back cover', async () => {
    jest.spyOn(Report, 'findById').mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          curatedItems: [
            {
              type: 'EVENT',
              category: 'MOU',
              title: 'Industry Collaboration MoU',
              description: 'Department of CSE signed an MoU for student internships and research.',
              date: '2026-12-01',
              departmentName: 'Computer Science & Engineering',
              photos: [],
            },
          ],
        }),
      }),
    });

    const result = await NewsletterPdfService.generatePdfBuffer(
      {
        _id: 'nl-1',
        name: 'BMSIT&M Newsletter — Volume 1, Issue 6',
        sourceReport: 'rep-1',
        periodStartDate: new Date('2026-12-01T00:00:00Z'),
        periodEndDate: new Date('2026-12-03T00:00:00Z'),
      },
      {
        instituteName: 'BMS Institute of Technology and Management',
        currentVolume: 1,
        currentIssue: 6,
        monthYear: 'December 2026',
        principalName: 'Dr. Sanjay H A',
        principalTitle: 'Principal, BMSIT&M',
      }
    );

    expect(result.monthYear).toBe('December 2026');
    expect(result.filename).toBe('December_2026_Newsletter.pdf');
    expect(Buffer.isBuffer(result.buffer)).toBe(true);
    expect(result.buffer.slice(0, 5).toString('utf8')).toBe('%PDF-');
    expect(result.buffer.length).toBeGreaterThan(10000);
  });

  it('sends clean PFA email body with signature and attaches the generated PDF', async () => {
    jest.spyOn(User, 'find').mockReturnValue({
      select: jest.fn().mockResolvedValue([
        { email: 'faculty1@bmsit.in', firstName: 'Asha', lastName: 'Rao' },
      ]),
    });
    jest.spyOn(SettingsService, 'getSettings').mockResolvedValue({
      instituteName: 'BMS Institute of Technology and Management',
      address: 'Avalahalli, Bengaluru - 560119',
      phone: '080 - 2952 1171',
      principalName: 'Dr. Sanjay H A',
      principalTitle: 'Principal, BMSIT&M',
      monthYear: 'December 2026',
    });
    jest.spyOn(NewsletterPdfService, 'generatePdfBuffer').mockResolvedValue({
      buffer: Buffer.from('%PDF-1.4 mock content'),
      filename: 'December_2026_Newsletter.pdf',
      monthYear: 'December 2026',
    });

    const stats = await EmailService.sendNewsletterToRecipients({
      _id: 'nl-2',
      name: 'BMSIT&M Newsletter — Volume 1, Issue 6',
      recipients: { roles: ['FACULTY'], departments: [] },
    });

    expect(stats).toEqual({ totalSent: 1, delivered: 1, bounced: 0 });
    expect(sendgridService.send).toHaveBeenCalledTimes(1);
    const payload = sendgridService.send.mock.calls[0][0];
    expect(payload.to).toBe('faculty1@bmsit.in');
    expect(payload.subject).toBe('Newsletter for the month of December 2026.');
    expect(payload.html).toContain('Dear Asha Rao,');
    expect(payload.html).toContain('PFA Newsletter for the month of December 2026.');
    expect(payload.html).toContain('Regards,');
    expect(payload.html).toContain('Dr. Sanjay H A');
    expect(payload.html).toContain('BMS Institute of Technology and Management');
    expect(payload.attachments).toHaveLength(1);
    expect(payload.attachments[0]).toMatchObject({
      filename: 'December_2026_Newsletter.pdf',
      type: 'application/pdf',
      disposition: 'attachment',
    });
  });
});
