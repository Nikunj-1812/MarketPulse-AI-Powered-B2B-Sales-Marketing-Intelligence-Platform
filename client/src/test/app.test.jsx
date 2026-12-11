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
import { NotificationDropdown } from '@/components/layout/NotificationDropdown';
import { Select } from '@/components/ui/FormControls';
import { AppTopbar } from '@/components/layout/AppTopbar';
import { CompaniesPage } from '@/features/companies/CompaniesPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { ProfilePage } from '@/features/auth/ProfilePage';
import { DemoRequestsTab } from '@/features/users/components/DemoRequestsTab';

const mockUseAuth = vi.fn();
const mockUseRealtime = vi.fn(() => ({
  unreadCount: 3,
  connected: true,
  recentNotifications: [],
  setUnreadCount: vi.fn(),
  setRecentNotifications: vi.fn(),
  syncNotifications: vi.fn(),
}));
const mockGetDashboard = vi.fn();
const mockMarkRead = vi.fn();
const mockMarkAllRead = vi.fn();
const mockCompaniesList = vi.fn();
const mockUsersList = vi.fn();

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
  notificationsApi: {
    markRead: (...args) => mockMarkRead(...args),
    markAllRead: (...args) => mockMarkAllRead(...args),
  },
}));

vi.mock('@/services/companies.api', () => ({
  companiesApi: {
    list: (...args) => mockCompaniesList(...args),
  },
}));

vi.mock('@/services/users.api', () => ({
  usersApi: {
    list: (...args) => mockUsersList(...args),
  },
}));

const mockDemoRequestsList = vi.fn();
vi.mock('@/services/demoRequests.api', () => ({
  demoRequestsApi: {
    list: (...args) => mockDemoRequestsList(...args),
    submit: vi.fn(),
    updateStatus: vi.fn(),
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

    // Demo accounts are hidden initially until clicking Demo Access button
    expect(screen.queryByText('admin@marketpulse.example.com')).not.toBeInTheDocument();

    const demoBtn = screen.getByRole('button', { name: /demo access/i });
    await user.click(demoBtn);

    expect(screen.getByRole('dialog', { name: /demo credentials/i })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    expect(
      screen.getByText('Select an account below to sign in directly to MarketPulse.')
    ).toBeInTheDocument();
    expect(screen.getByText('Aarav Mehta')).toBeInTheDocument();
    expect(screen.getByText('Neha Kapoor')).toBeInTheDocument();
    expect(screen.getByText('Rohan Desai')).toBeInTheDocument();
    expect(screen.getByText('Kavya Iyer')).toBeInTheDocument();

    // Pressing Escape closes modal and restores body overflow
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /demo credentials/i })).not.toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe('hidden');

    // Reopen, close with X button, then reopen and select Admin account
    await user.click(demoBtn);
    await user.click(screen.getByRole('button', { name: /close demo credentials modal/i }));
    expect(screen.queryByRole('dialog', { name: /demo credentials/i })).not.toBeInTheDocument();

    await user.click(demoBtn);
    await user.click(screen.getByRole('button', { name: /aarav mehta/i }));

    // Populates email + password, closes modal, and immediately logs in (1-click)
    expect(screen.queryByRole('dialog', { name: /demo credentials/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveValue(
      'admin@marketpulse.example.com'
    );
    expect(screen.getByLabelText(/password/i)).toHaveValue('Demo@12345');
    expect(loginFn).toHaveBeenCalledTimes(1);
    expect(loginFn).toHaveBeenCalledWith({
      email: 'admin@marketpulse.example.com',
      password: 'Demo@12345',
    });

    const forgotLink = screen.getByRole('link', { name: /forgot password/i });
    expect(forgotLink).toHaveAttribute('href', '/forgot-password');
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
    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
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
      .mockResolvedValue(samplePayload)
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

    expect(await screen.findByText('33.3%')).toBeInTheDocument();
    expect(screen.getByText('Jewellery Manufacturing')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view all accounts/i })).toBeInTheDocument();
    expect(screen.queryByText('85 · High Intent')).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: /select analytics date range/i }));
    await user.click(screen.getByRole('option', { name: /last 7 days/i }));
    expect(mockGetDashboard).toHaveBeenLastCalledWith({ range: '7d' });

    // Selecting Custom Date Range opens styled DateRangePicker with Start/End/Cancel/Apply
    await user.click(screen.getByRole('combobox', { name: /select analytics date range/i }));
    await user.click(screen.getByRole('option', { name: /custom date range/i }));
    expect(screen.getByRole('dialog', { name: /custom date range picker/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByRole('dialog', { name: /custom date range picker/i })).not.toBeInTheDocument();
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

  it('toggles header NotificationDropdown, closes on outside click, and marks single/all notifications read', async () => {
    const user = userEvent.setup();
    const setUnreadCount = vi.fn();
    const setRecentNotifications = vi.fn();
    const syncNotifications = vi.fn();

    mockMarkRead.mockResolvedValue({ data: { unreadCount: 1 } });
    mockMarkAllRead.mockResolvedValue({ data: { unreadCount: 0 } });

    mockUseRealtime.mockReturnValue({
      unreadCount: 2,
      connected: true,
      recentNotifications: [
        {
          _id: 'n1',
          title: 'High Intent Alert',
          message: 'Rajputana Jewellers reached 85 intent score.',
          isRead: false,
          createdAt: '2026-12-08T10:00:00.000Z',
        },
        {
          _id: 'n2',
          title: 'Lead Assigned',
          message: 'New ERP lead assigned to you.',
          isRead: false,
          createdAt: '2026-12-08T09:00:00.000Z',
        },
      ],
      setUnreadCount,
      setRecentNotifications,
      syncNotifications,
    });

    render(
      <div>
        <div data-testid="outside-area">Outside</div>
        <ToastProvider>
          <MemoryRouter>
            <NotificationDropdown />
          </MemoryRouter>
        </ToastProvider>
      </div>
    );

    const bellBtn = screen.getByRole('button', { name: /notifications \(2 unread\)/i });
    expect(screen.getByTestId('unread-badge')).toHaveTextContent('2');

    // Open dropdown
    await user.click(bellBtn);
    expect(syncNotifications).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: /notifications panel/i })).toBeInTheDocument();
    expect(screen.getByText('High Intent Alert')).toBeInTheDocument();

    // Mark single notification read
    const markSingleBtns = screen.getAllByRole('button', { name: /^mark as read$/i });
    await user.click(markSingleBtns[0]);
    expect(mockMarkRead).toHaveBeenCalledWith('n1');
    expect(setUnreadCount).toHaveBeenCalledWith(1);

    // Mark all read
    await user.click(screen.getByRole('button', { name: /mark all as read/i }));
    expect(mockMarkAllRead).toHaveBeenCalledTimes(1);
    expect(setUnreadCount).toHaveBeenCalledWith(0);

    // Clicking outside closes panel
    await user.click(screen.getByTestId('outside-area'));
    expect(screen.queryByRole('dialog', { name: /notifications panel/i })).not.toBeInTheDocument();

    // Clicking bell toggles open then closed again
    await user.click(bellBtn);
    expect(screen.getByRole('dialog', { name: /notifications panel/i })).toBeInTheDocument();
    await user.click(bellBtn);
    expect(screen.queryByRole('dialog', { name: /notifications panel/i })).not.toBeInTheDocument();
  });

  it('supports keyboard navigation, disabled options, outside-click close in CustomSelect and AppTopbar Account Menu', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    const logoutFn = vi.fn();

    mockUseAuth.mockReturnValue({
      user: { _id: 'u1', name: 'Aarav Mehta', email: 'aarav@mp.com', role: 'Admin' },
      logout: logoutFn,
    });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <div>
            <div data-testid="select-outside">Outside</div>
            <AppTopbar onOpenMobileMenu={vi.fn()} />
            <Select aria-label="Stage selector" value="New" onChange={handleSelect}>
              <option value="New">New</option>
              <option value="Qualified">Qualified</option>
              <option value="Locked" disabled>
                Locked Stage
              </option>
            </Select>
          </div>
        </MemoryRouter>
      </ToastProvider>
    );

    const trigger = screen.getByRole('combobox', { name: /stage selector/i });
    trigger.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /locked stage/i })).toHaveAttribute(
      'aria-disabled',
      'true'
    );

    // Move down to Qualified and select via Enter
    await user.keyboard('{ArrowDown}{Enter}');
    expect(handleSelect).toHaveBeenCalledWith(
      expect.objectContaining({ target: expect.objectContaining({ value: 'Qualified' }) })
    );
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Open again & close with Escape
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Open AppTopbar Account Menu & click Sign Out
    await user.click(screen.getByRole('button', { name: /account menu/i }));
    expect(screen.getByRole('menu', { name: /profile and account actions/i })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: /sign out/i }));
    expect(logoutFn).toHaveBeenCalledTimes(1);
  });

  it('renders all CompaniesPage filters in a single horizontal row and updates query filters', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      user: { _id: 'u1', name: 'Aarav Mehta', role: 'Admin' },
    });
    mockUsersList.mockResolvedValue({ data: { items: [] } });
    mockCompaniesList.mockResolvedValue({
      data: {
        items: [],
        filters: {
          industries: ['Jewellery Manufacturing', 'Jewellery Retail'],
          locations: ['Mumbai, India', 'Jaipur, India'],
        },
      },
      meta: { pagination: { page: 1, totalPages: 1, totalItems: 0 } },
    });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/companies']}>
          <CompaniesPage />
        </MemoryRouter>
      </ToastProvider>
    );

    const searchInput = await screen.findByPlaceholderText('Search company, city...');
    const toolbar = searchInput.closest('div').parentElement;
    expect(toolbar.className).toContain('flex-nowrap');

    expect(screen.getByRole('combobox', { name: /filter by industry/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /filter by location/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /filter by company size/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /filter by status/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /filter by intent level/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /sort companies/i })).toBeInTheDocument();

    // Selecting Intent filter triggers backend API call with intentLevel='High'
    await user.click(screen.getByRole('combobox', { name: /filter by intent level/i }));
    await user.click(screen.getByRole('option', { name: /high intent/i }));
    expect(mockCompaniesList).toHaveBeenLastCalledWith(
      expect.objectContaining({ intentLevel: 'High', page: 1 })
    );
  });

  it('renders MarketPulse public LandingPage sections, sample showcase tabs, and legal notice modal', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      initializing: false,
    });

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/']}>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(
      screen.getByRole('heading', { level: 1 })
    ).toHaveTextContent(/TURN\s+BUYING\s+SIGNALS\s+INTO\s+BUSINESS\s+GROWTH\./i);

    expect(screen.getAllByRole('link', { name: /login/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /get started/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/Sample \/ Demonstration Workspace Preview/i)).toBeInTheDocument();

    // Select a different module in the Platform Architecture inspector
    await user.click(screen.getByRole('button', { name: /explainable 0–100 scoring/i }));
    expect(screen.getByText(/04 \/ 08/)).toBeInTheDocument();

    // Switch Workspace Showcase tab
    await user.click(screen.getByRole('tab', { name: /intent breakdown/i }));
    expect(screen.getByText(/Pricing page evaluated/i)).toBeInTheDocument();

    // Open and close Privacy Policy modal
    await user.click(screen.getByRole('button', { name: /privacy policy/i }));
    expect(
      screen.getByRole('dialog', { name: /privacy & educational data notice/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close modal/i }));
    expect(
      screen.queryByRole('dialog', { name: /privacy & educational data notice/i })
    ).not.toBeInTheDocument();
  });

  it('validates RegisterPage fields and enters Pending Approval confirmation without auto-login', async () => {
    const user = userEvent.setup();
    const registerFn = vi.fn().mockResolvedValue({
      pendingApproval: true,
      user: { name: 'Riya Kapoor', email: 'riya@zaveri.example.com', status: 'Pending Approval' },
    });
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      register: registerFn,
    });

    render(
      <ToastProvider>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/register']}>
            <RegisterPage />
          </MemoryRouter>
        </ThemeProvider>
      </ToastProvider>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Riya Kapoor');
    await user.type(screen.getByLabelText(/work email/i), 'riya@zaveri.example.com');
    await user.type(screen.getByLabelText(/company name/i), 'Zaveri Jewels');
    await user.type(screen.getByLabelText(/job title/i), 'Sales Ops');
    await user.type(screen.getByLabelText(/department/i), 'Revenue');

    // Open Requested Role dropdown -> verify Admin is NOT selectable, choose Sales Manager
    await user.click(screen.getByRole('combobox', { name: /requested role/i }));
    expect(screen.queryByRole('option', { name: /^admin$/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /sales manager/i }));

    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /submit registration for approval/i }));

    expect(registerFn).toHaveBeenCalledWith(
      expect.objectContaining({ requestedRole: 'Sales Manager' })
    );
    expect(await screen.findByText(/registration pending approval/i)).toBeInTheDocument();
    expect(screen.getByText(/riya@zaveri.example.com/i)).toBeInTheDocument();
  });

  it('displays DemoRequestsTab with receiving Admin name & username and no Approve/Reject user buttons', async () => {
    mockDemoRequestsList.mockResolvedValue({
      data: {
        responsibleAdmin: { _id: 'a1', name: 'Aarav Mehta', username: 'admin' },
        items: [
          {
            _id: 'dr1',
            requesterName: 'Priya Shah',
            email: 'priya@shah.example.com',
            companyName: 'Shah Jewels',
            phone: '+91 98200 77889',
            message: 'Want live walkthrough',
            status: 'New',
            assignedAdminName: 'Aarav Mehta',
            assignedAdminUsername: 'admin',
            createdAt: new Date().toISOString(),
          },
        ],
      },
      meta: { pagination: { page: 1, totalPages: 1, totalItems: 1 } },
    });

    render(
      <ToastProvider>
        <ThemeProvider>
          <MemoryRouter>
            <DemoRequestsTab />
          </MemoryRouter>
        </ThemeProvider>
      </ToastProvider>
    );

    expect(await screen.findByText('Priya Shah')).toBeInTheDocument();
    expect(screen.getAllByText('Aarav Mehta').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/@admin/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /^approve$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^reject$/i })).not.toBeInTheDocument();
  });

  it('renders redesigned ProfilePage tabs with read-only role and security/notifications settings', async () => {
    const user = userEvent.setup();
    mockUseAuth.mockReturnValue({
      user: {
        _id: 'u-prof',
        name: 'Vikram Singh',
        email: 'vikram@marketpulse.example.com',
        role: 'Sales Representative',
        status: 'Active',
        emailVerified: true,
        notificationPreferences: { securityAlerts: true, newLead: true },
        appearancePreferences: { theme: 'light', defaultDateRange: '30d', tableDensity: 'comfortable' },
      },
      setUser: vi.fn(),
      initializing: false,
      logout: vi.fn(),
    });

    render(
      <ToastProvider>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <ProfilePage />
          </MemoryRouter>
        </ThemeProvider>
      </ToastProvider>
    );

    expect(screen.getByText(/assigned role \(read-only\)/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^notifications$/i }));
    expect(screen.getByText(/security alerts \(required\)/i)).toBeInTheDocument();
  });
});
