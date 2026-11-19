jest.mock('../../services/emailService', () => ({}));

const NewsletterService = require('../../services/newsletterService');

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
