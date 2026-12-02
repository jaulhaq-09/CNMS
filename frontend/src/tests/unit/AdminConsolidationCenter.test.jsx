import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import AdminConsolidationCenter from '../../components/report/AdminConsolidationCenter'
import reportService from '../../services/reportService'
import newsletterService from '../../services/newsletterService'

vi.mock('../../services/reportService', () => ({
  default: {
    getCoordinatorReports: vi.fn(),
    consolidateAndPublish: vi.fn(),
  },
}))

vi.mock('../../services/newsletterService', () => ({
  default: {
    generateAndPublish: vi.fn(),
  },
}))

const sampleCoordinatorReports = [
  {
    _id: 'report-coord-1',
    name: 'November Cluster 1 Report',
    cluster: 'cluster-1',
    createdAt: '2026-11-28T10:00:00.000Z',
    status: 'SUBMITTED_TO_ADMIN',
    curatedItems: [
      {
        id: 'item-1',
        title: 'MoU with Tech Park',
        category: 'MOU',
        department: 'CSE',
        date: '2026-11-10',
        description: 'Industry collaboration',
      },
      {
        id: 'item-2',
        title: 'International Conference Keynote',
        category: 'RESOURCE_PERSON',
        department: 'CSE',
        date: '2026-11-12',
        description: 'Keynote lecture',
      },
    ],
    submittedBy: {
      firstName: 'Dr. Coordinator',
      lastName: 'One',
      email: 'coord1@bmsit.in',
    },
  },
]

describe('AdminConsolidationCenter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reportService.getCoordinatorReports.mockResolvedValue({ data: sampleCoordinatorReports })
  })

  it('renders consolidation center and loads pending coordinator reports', async () => {
    render(
      <BrowserRouter>
        <AdminConsolidationCenter />
      </BrowserRouter>
    )

    expect(
      screen.getByText(/Collect cluster reports from all coordinators/i)
    ).toBeInTheDocument()
    expect(screen.getByText('Report & Cluster')).toBeInTheDocument()

    await waitFor(() => {
      expect(reportService.getCoordinatorReports).toHaveBeenCalled()
    })

    expect(screen.getByText('November Cluster 1 Report')).toBeInTheDocument()
    expect(screen.getByText('Cluster: cluster-1')).toBeInTheDocument()
  })

  it('allows clicking Preview Formatted Report to view individual cluster report in BMSIT layout', async () => {
    render(
      <BrowserRouter>
        <AdminConsolidationCenter />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(reportService.getCoordinatorReports).toHaveBeenCalled()
    })

    const previewBtn = screen.getByText('Preview Formatted Report')
    fireEvent.click(previewBtn)

    await waitFor(() => {
      expect(screen.getByText('MoU with Tech Park')).toBeInTheDocument()
    })
  })

  it('allows selecting report via Select All and opening master preview', async () => {
    render(
      <BrowserRouter>
        <AdminConsolidationCenter />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(reportService.getCoordinatorReports).toHaveBeenCalled()
    })

    const selectAllBtn = screen.getByRole('button', { name: 'Select All' })
    fireEvent.click(selectAllBtn)

    await waitFor(() => {
      expect(screen.getByText(/Preview Master Consolidated Report/i)).toBeInTheDocument()
    })

    const masterPreviewBtn = screen.getByText(/Preview Master Consolidated Report/i)
    fireEvent.click(masterPreviewBtn)

    expect(screen.getByText(/Master Consolidated Institutional Report Preview/i)).toBeInTheDocument()
  })
})
