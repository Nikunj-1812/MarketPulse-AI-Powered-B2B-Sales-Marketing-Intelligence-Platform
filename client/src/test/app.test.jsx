import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import {
  computeKpiInsights,
  IndustryDonutChart,
} from '@/features/dashboard/components/DashboardCharts';
import { LoginPage } from '@/features/auth/LoginPage';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { IntentBadge, LeadStatusBadge, TaskStatusBadge } from '@/components/ui/Badges';
import { AppErrorBoundary } from '@/components/ui/AppErrorBoundary';
import {
  BrandedLoadingScreen,
  ChartSkeleton,
  KpiGridSkeleton,
} from '@/components/ui/Skeletons';
import {
  BulkActionBar,
  ColumnVisibilityMenu,
} from '@/components/tables/DataTableControls';
import { ConfirmDialog } from '@/components/ui/Modal';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

const mockUseAuth = vi.fn();
const mockUseRealtime = vi.fn(() => ({
  unreadCount: 3,
  connected: true,
  recentNotifications: [],
}));
const mockGetDashboard = vi.fn();

vi.mock('@/app/providers/AuthProvider', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/app/providers/SocketProvider', () => ({
  useRealtimeNotifications: () => mockUseRealtime(),
}));

vi.mock('@/services/operations.api', () => ({
  analyticsApi: {
    getDashboard: (...args) => mockGetDashboard(...args),
  },
}));

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => (
      <div style={{ width: 640, height: 280 }}>{children}</div>
    ),
  };
});

describe('MarketPulse Frontend Component & RBAC Navigation Tests', () => {
  it('validates LoginPage form inputs and supports Demo Role Quick Fill', async () => {
    const user = userEvent.setup();
    const loginFn = vi.fn();
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      login: loginFn,
    });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(
      await screen.findByText(/enter a valid work email address/i)
    ).toBeInTheDocument();

    // Click Admin 1-click demo button and check forgot-password helper notice
    await user.click(screen.getByRole('button', { name: /admin/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue(
      'admin@marketpulse.example.com'
    );
    expect(loginFn).toHaveBeenCalledWith({
      email: 'admin@marketpulse.example.com',
      password: expect.any(String),
    });

    await user.click(screen.getByRole('button', { name: /forgot password/i }));
    expect(
      screen.getByText(/password resets are handled by your marketpulse administrator/i)
    ).toBeInTheDocument();
  });

  it('renders role-scoped sidebar navigation (Sales Rep hides Campaigns & User Management)', () => {
    mockUseAuth.mockReturnValue({
      user: {
        _id: 'u1',
        name: 'Rohan Desai',
        role: 'Sales Representative',
      },
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppSidebar mobileOpen={false} />
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Companies')).toBeInTheDocument();
    expect(screen.getByText('Leads & Pipeline')).toBeInTheDocument();
    expect(screen.queryByText('Campaigns')).not.toBeInTheDocument();
    expect(screen.queryByText('User Management')).not.toBeInTheDocument();

    unmount();

    // Admin sees both Campaigns and User Management
    mockUseAuth.mockReturnValue({
      user: {
        _id: 'u2',
        name: 'Aarav Mehta',
        role: 'Admin',
      },
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppSidebar mobileOpen={false} />
      </MemoryRouter>
    );

    expect(screen.getByText('Campaigns')).toBeInTheDocument();
    expect(screen.getByText('User Management')).toBeInTheDocument();
  });

  it('communicates intent and workflow statuses via explicit text labels, never color alone', () => {
    render(
      <div>
        <IntentBadge score={85} />
        <IntentBadge score={50} />
        <IntentBadge score={15} />
        <LeadStatusBadge status="Negotiation" />
        <TaskStatusBadge status="Overdue" />
      </div>
    );

    expect(screen.getByText('85 · High Intent')).toBeInTheDocument();
    expect(screen.getByText('50 · Medium Intent')).toBeInTheDocument();
    expect(screen.getByText('15 · Low Intent')).toBeInTheDocument();
    expect(screen.getByText('Negotiation')).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();
  });

  it('renders BrandedLoadingScreen and layout-matched Skeleton components with accessibility roles', () => {
    render(
      <div>
        <BrandedLoadingScreen title="MarketPulse" subtitle="Preparing test workspace" />
        <KpiGridSkeleton count={4} />
        <ChartSkeleton />
      </div>
    );

    expect(screen.getByRole('status', { name: /loading marketpulse workspace/i })).toBeInTheDocument();
    expect(screen.getByText('Preparing test workspace')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading KPI cards')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading chart')).toBeInTheDocument();
  });

  it('catches runtime render crashes in AppErrorBoundary and recovers on Try Again', async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldCrash = true;

    function CrashableChild() {
      if (shouldCrash) {
        throw new Error('Simulated chart crash');
      }
      return <div>Recovered Workspace</div>;
    }

    render(
      <AppErrorBoundary>
        <CrashableChild />
      </AppErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('Simulated chart crash')).toBeInTheDocument();

    shouldCrash = false;
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(screen.getByText('Recovered Workspace')).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it('handles ColumnVisibilityMenu, BulkActionBar, and ConfirmDialog interactions', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onClear = vi.fn();
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <div>
        <ColumnVisibilityMenu
          columns={[
            { key: 'name', label: 'Company Name', locked: true },
            { key: 'industry', label: 'Industry' },
          ]}
          visibleKeys={['name', 'industry']}
          onToggle={onToggle}
        />
        <BulkActionBar selectedCount={2} onClear={onClear}>
          <button type="button">Bulk Archive</button>
        </BulkActionBar>
        <ConfirmDialog
          open
          title="Archive Selected"
          description="Confirm archiving 2 items."
          confirmLabel="Archive"
          onConfirm={onConfirm}
          onClose={onClose}
        />
      </div>
    );

    await user.click(screen.getByRole('button', { name: /columns/i }));
    const industryItem = screen.getByRole('menuitemcheckbox', { name: /industry/i });
    await user.click(industryItem);
    expect(onToggle).toHaveBeenCalledWith('industry');

    expect(screen.getByText('2 rows selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(onClear).toHaveBeenCalled();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^archive$/i }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it('loads DashboardPage KPIs, supports date range filtering, and retries after API errors', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      user: { _id: 'u-admin', name: 'Aarav Mehta', role: 'Admin' },
    });

    const samplePayload = {
      data: {
        generatedAt: '2026-12-08T10:00:00.000Z',
        dateRange: { range: 'all', startDate: null, endDate: null },
        kpis: {
          totalCompanies: 12,
          totalContacts: 24,
          totalLeads: 18,
          highIntentAccounts: 4,
          activeCampaigns: 3,
          convertedLeads: 6,
          conversionRate: 33.3,
          revenuePipeline: 2500000,
        },
        charts: {
          leadsByStatus: [{ status: 'New', count: 5, value: 450000 }],
          companiesByIndustry: [
            { industry: 'Jewellery Manufacturing', count: 8, avgIntentScore: 72 },
            { industry: 'Jewellery Retail', count: 4, avgIntentScore: 54 },
          ],
          monthlyLeadGeneration: [
            { month: 'Nov 26', created: 4, converted: 1 },
            { month: 'Dec 26', created: 6, converted: 2 },
          ],
          campaignPerformance: [
            { campaignId: 'c1', name: 'Q4 Outreach', status: 'Active', targetedCompanies: 4, enquiries: 2, convertedLeads: 1, conversionRate: 25 },
          ],
          highIntentCompanies: [
            { _id: 'comp1', name: 'Rajputana Jewellers', location: 'Jaipur, India', size: 'Large', intentScore: 85, intentCategory: 'High Intent' },
          ],
          salesRepPerformance: [
            { repId: 'rep1', name: 'Rohan Desai', totalLeads: 6, convertedLeads: 3, pipelineValue: 900000, conversionRate: 50 },
          ],
        },
      },
    };

    mockGetDashboard
      .mockRejectedValueOnce(new Error('Database timeout'))
      .mockResolvedValueOnce(samplePayload)
      .mockResolvedValueOnce({
        data: {
          ...samplePayload.data,
          dateRange: {
            range: '7d',
            startDate: '2026-12-01T10:00:00.000Z',
            endDate: '2026-12-08T10:00:00.000Z',
          },
        },
      });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/database timeout/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Rajputana Jewellers')).toBeInTheDocument();
    expect(screen.getByText('33.3%')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/select analytics date range/i), '7d');
    expect(mockGetDashboard).toHaveBeenLastCalledWith({ range: '7d' });
  });

  it('toggles Light and Dark theme classes and persists selection in localStorage', async () => {
    const user = userEvent.setup();
    window.localStorage.removeItem('marketpulse_theme');
    document.documentElement.classList.remove('dark');

    render(
      <ThemeProvider>
        <ThemeToggle showLabel />
      </ThemeProvider>
    );

    const toggleBtn = screen.getByRole('button', { name: /switch to dark mode/i });
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    await user.click(toggleBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('marketpulse_theme')).toBe('dark');
    expect(
      screen.getByRole('button', { name: /switch to light mode/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /switch to light mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('marketpulse_theme')).toBe('light');
  });

  it('renders IndustryDonutChart center count + percentage legend and computes real KPI insights', () => {
    render(
      <IndustryDonutChart
        data={[
          { industry: 'Jewellery Manufacturing', count: 6, avgIntentScore: 76 },
          { industry: 'Diamond Wholesale', count: 4, avgIntentScore: 58 },
        ]}
      />
    );

    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Companies')).toBeInTheDocument();
    expect(screen.getByText('Jewellery Manufacturing')).toBeInTheDocument();
    expect(screen.getByText('(60%)')).toBeInTheDocument();
    expect(screen.getByText('Diamond Wholesale')).toBeInTheDocument();
    expect(screen.getByText('(40%)')).toBeInTheDocument();

    const insights = computeKpiInsights(
      {
        totalCompanies: 10,
        totalContacts: 25,
        totalLeads: 8,
        highIntentAccounts: 4,
        convertedLeads: 2,
        conversionRate: 25,
        revenuePipeline: 600000,
        convertedRevenue: 400000,
      },
      {
        companiesByIndustry: [{ count: 6 }, { count: 4 }],
        monthlyLeadGeneration: [
          { month: 'Nov 26', created: 4, converted: 1 },
          { month: 'Dec 26', created: 6, converted: 2 },
        ],
        highIntentCompanies: [{ intentScore: 85 }, { intentScore: 50 }],
        campaignPerformance: [{ conversionRate: 25 }],
        leadsByStatus: [{ status: 'New', count: 3, value: 300000 }],
      }
    );

    expect(insights.totalLeads.badge.label).toBe('+50% MoM');
    expect(insights.highIntentAccounts.badge.label).toBe('40% of total');
    expect(insights.revenuePipeline.badge.label).toBe('40% won share');
  });
});
