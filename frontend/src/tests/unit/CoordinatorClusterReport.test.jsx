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
    getApprovedActivities: vi.fn(),
    getCoordinatorReports: vi.fn(),
    forwardClusterReport: vi.fn(),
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
    reportService.getApprovedActivities.mockResolvedValue({ data: sampleActivities })
    reportService.getCoordinatorReports.mockResolvedValue({ data: [] })
  })

  it('renders correctly and loads approved activities for coordinator', async () => {
    render(<CoordinatorClusterReport />)

    expect(screen.getByText('Cluster Faculty Activity Report')).toBeInTheDocument()
    expect(screen.getByText('Formatted Report')).toBeInTheDocument()
    expect(screen.getByText('Curate & Filter')).toBeInTheDocument()

    await waitFor(() => {
      expect(reportService.getApprovedActivities).toHaveBeenCalled()
    })
  })

  it('switches between Formatted view and Curate view seamlessly', async () => {
    render(<CoordinatorClusterReport />)

    await waitFor(() => {
      expect(reportService.getApprovedActivities).toHaveBeenCalled()
    })

    const curateBtn = screen.getByText('Curate & Filter')
    fireEvent.click(curateBtn)

    expect(screen.getByText('Select All')).toBeInTheDocument()
    expect(screen.getByText('Deselect All')).toBeInTheDocument()

    const formattedBtn = screen.getByText('Formatted Report')
    fireEvent.click(formattedBtn)
    expect(screen.getAllByText(/BMS INSTITUTE OF TECHNOLOGY/i).length).toBeGreaterThan(0)
  })

  it('allows opening the confirmation modal to forward the report', async () => {
    render(<CoordinatorClusterReport />)

    await waitFor(() => {
      expect(reportService.getApprovedActivities).toHaveBeenCalled()
    })

    const forwardBtn = screen.getByText('Forward Formatted Report to Admin')
    fireEvent.click(forwardBtn)

    expect(screen.getByText('Forward cluster report to Admin')).toBeInTheDocument()
  })
})
