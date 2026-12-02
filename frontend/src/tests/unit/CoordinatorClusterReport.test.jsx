import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { useSelector } from 'react-redux'
import CoordinatorClusterReport from '../../components/report/CoordinatorClusterReport'
import FormattedBmsitReportDocument, {
  groupActivitiesByMomentum,
  photoSrc,
} from '../../components/report/FormattedBmsitReportDocument'
import reportService from '../../services/reportService'

vi.mock('react-redux', () => ({ useSelector: vi.fn() }))
vi.mock('../../services/reportService', () => ({
  default: {
    getAll: vi.fn(),
    getApprovedActivities: vi.fn(),
    getCoordinatorReports: vi.fn(),
    consolidateClusterReport: vi.fn(),
    forwardClusterReportById: vi.fn(),
    forwardClusterReport: vi.fn(),
    delete: vi.fn(),
  },
}))

const sampleActivities = [
  {
    id: 'act-1',
    title: 'MoU signed with ABC Corp',
    category: 'MOU',
    type: 'MOU',
    department: 'CSE',
    date: '2026-11-15',
    description: 'Signed industry partnership MoU.',
    facultyName: 'Dr. John Doe',
    included: true,
  },
  {
    id: 'act-2',
    title: 'Guest Lecture on AI',
    category: 'EVENTS_CONDUCTED',
    type: 'EVENT',
    department: 'CSE',
    date: '2026-11-20',
    description: 'AI Workshop conducted for students.',
    facultyName: 'Dr. Jane Smith',
    included: true,
  },
  {
    id: 'act-3',
    title: 'Keynote Speaker at IEEE Conf',
    category: 'RESOURCE_PERSON',
    type: 'FACULTY_RESOURCE',
    department: 'CSE',
    date: '2026-11-22',
    description: 'Delivered keynote speech.',
    facultyName: 'Dr. John Doe',
    included: true,
  },
]

describe('FormattedBmsitReportDocument helpers', () => {
  it('photoSrc correctly handles full URLs and relative paths', () => {
    expect(photoSrc('https://example.com/photo.jpg')).toBe('https://example.com/photo.jpg')
    expect(photoSrc('data:image/png;base64,123')).toBe('data:image/png;base64,123')
    expect(photoSrc('')).toBe('')
    expect(photoSrc('/uploads/pic.jpg')).toContain('/uploads/pic.jpg')
  })

  it('groupActivitiesByMomentum categorizes activities into proper sections', () => {
    const groups = groupActivitiesByMomentum(sampleActivities)
    expect(groups.length).toBeGreaterThan(0)
    const titles = groups.map((g) => g.title)
    expect(titles).toContain('Memorandum of Understanding')
    expect(titles).toContain('Events Conducted')
    expect(titles).toContain('Faculty as Resource Person')
  })

  it('renders FormattedBmsitReportDocument without crashing', () => {
    const { container } = render(
      <FormattedBmsitReportDocument
        title="November 2026 Monthly Report"
        subtitle="Cluster 2"
        items={sampleActivities}
        clusters={['cluster-2']}
      />
    )
    expect(screen.getAllByText(/BMS INSTITUTE OF TECHNOLOGY/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/November 2026 Monthly Report/)).toBeInTheDocument()
    expect(screen.getByText('MoU signed with ABC Corp')).toBeInTheDocument()
    expect(container).toBeDefined()
  })

  it('renders description, photos, and descriptionAfter in order', () => {
    const items = [
      {
        id: 'placement-1',
        title: 'Placement Activities',
        category: 'PLACEMENT_ACTIVITY',
        type: 'EVENT',
        date: '2026-02-28',
        description: 'Top placement summary stats',
        photos: [{ url: '/uploads/events/logo1.jpg', caption: 'Company Logos' }],
        descriptionAfter: '12 members were selected for BL Kashyap & Sons Ltd.',
        included: true,
      },
    ]

    const { container } = render(
      <FormattedBmsitReportDocument title="Placement Report" items={items} />
    )

    const html = container.innerHTML
    const descIdx = html.indexOf('Top placement summary stats')
    const imgIdx = html.indexOf('/uploads/events/logo1.jpg')
    const afterIdx = html.indexOf('12 members were selected for BL Kashyap')

    expect(descIdx).toBeGreaterThan(-1)
    expect(imgIdx).toBeGreaterThan(descIdx)
    expect(afterIdx).toBeGreaterThan(imgIdx)
  })

  it('groups Alumni Interaction entries separately from Events Conducted and omits auto titles', () => {
    const items = [
      {
        id: 'al-1',
        title: 'Alumni Interaction (1) - 2026-03-24',
        category: 'ALUMNI_INTERACTION',
        type: 'EVENT',
        date: '2026-03-24',
        description: 'An alumni talk by Mr. Rakesh G. B was organized.',
        photos: [{ url: '/uploads/events/al1.jpg' }],
      },
      {
        id: 'al-2',
        title: 'Alumni Interaction (2) - 2026-03-25',
        category: 'ALUMNI_INTERACTION',
        type: 'EVENT',
        date: '2026-03-25',
        description: 'CSE organized an Alumni Talk featuring Mr. Shri Adithya M.',
        photos: [{ url: '/uploads/events/al2a.jpg' }, { url: '/uploads/events/al2b.jpg' }],
      },
    ]

    const groups = groupActivitiesByMomentum(items)
    expect(groups).toHaveLength(1)
    expect(groups[0].title).toBe('Alumni Interaction')

    render(<FormattedBmsitReportDocument title="Alumni Flow" items={items} />)
    expect(screen.getByText('An alumni talk by Mr. Rakesh G. B was organized.')).toBeInTheDocument()
    expect(screen.queryByText(/Alumni Interaction \(1\) - 2026-03-24/)).not.toBeInTheDocument()
  })
})

describe('CoordinatorClusterReport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useSelector.mockImplementation((selector) =>
      selector({
        auth: {
          user: {
            _id: 'user-coord-1',
            firstName: 'Coord',
            lastName: 'Leader',
            role: 'COORDINATOR',
            roles: ['COORDINATOR'],
            clusters: ['cluster-1', 'cluster-2'],
            department: { _id: 'dept-1', name: 'Computer Science & Engineering' },
          },
        },
      })
    )
    reportService.getAll.mockResolvedValue({ data: [] })
    reportService.getApprovedActivities.mockResolvedValue({ data: sampleActivities })
    reportService.getCoordinatorReports.mockResolvedValue({ data: [] })
    reportService.consolidateClusterReport.mockResolvedValue({
      data: {
        _id: 'draft-1',
        name: 'Cluster Report - cluster-1',
        type: 'CLUSTER_REPORT',
        status: 'DRAFT',
        curatedItems: sampleActivities,
      },
    })
  })

  it('renders correctly and loads approved activities for coordinator', async () => {
    render(<CoordinatorClusterReport />)

    expect(screen.getByText('Cluster Faculty Activity Report')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Preview/i })).toBeInTheDocument()
    expect(screen.getByText('Select All')).toBeInTheDocument()

    await waitFor(() => {
      expect(reportService.getApprovedActivities).toHaveBeenCalled()
    })
  })

  it('opens fullscreen preview modal and closes cleanly', async () => {
    render(<CoordinatorClusterReport />)

    await waitFor(() => {
      expect(reportService.getApprovedActivities).toHaveBeenCalled()
    })

    const previewBtn = screen.getByRole('button', { name: /^Preview/i })
    fireEvent.click(previewBtn)
    expect(screen.getAllByText(/BMS INSTITUTE OF TECHNOLOGY/i).length).toBeGreaterThan(0)

    const closeBtn = screen.getByText('Close')
    fireEvent.click(closeBtn)
    expect(screen.getByText('Deselect All')).toBeInTheDocument()
  })

  it('consolidates cluster activities and opens the forward confirmation modal', async () => {
    render(<CoordinatorClusterReport />)

    await waitFor(() => {
      expect(reportService.getApprovedActivities).toHaveBeenCalled()
    })

    const consolidateBtn = screen.getByRole('button', { name: /Consolidate Report/i })
    fireEvent.click(consolidateBtn)

    await waitFor(() => {
      expect(reportService.consolidateClusterReport).toHaveBeenCalled()
    })

    const forwardBtn = await screen.findByRole('button', { name: /Forward to Admin/i })
    fireEvent.click(forwardBtn)

    expect(screen.getByText('Forward cluster report to Admin')).toBeInTheDocument()
  })
})
