import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Building2,
  Calendar,
  Clock,
  Flame,
  IndianRupee,
  Megaphone,
  Percent,
  RefreshCw,
  Target,
  Users,
} from 'lucide-react';
import { analyticsApi } from '@/services/operations.api';
import { ROLES, CHART_COLORS, LEAD_STAGE_COLORS } from '@/lib/constants';
import {
  formatCompactINR,
  formatDateTime,
  formatINR,
} from '@/lib/formatters';
import { useAuth } from '@/app/providers/AuthProvider';
import { useTheme } from '@/app/providers/ThemeProvider';
import { IntentBadge, CampaignStatusBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card, StatCard } from '@/components/ui/Card';
import {
  EmptyState,
  ErrorState,
  PageHeader,
} from '@/components/ui/FeedbackStates';
import { Input, Select } from '@/components/ui/FormControls';
import {
  ChartSkeleton,
  KpiGridSkeleton,
} from '@/components/ui/Skeletons';
import {
  computeKpiInsights,
  DashboardTooltip,
  HighIntentBarChart,
  IndustryDonutChart,
} from './components/DashboardCharts';

const RANGE_OPTIONS = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'custom', label: 'Custom Date Range' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const gridStroke = isDark ? '#303030' : '#E5E5E5';
  const tickFill = isDark ? '#A3A3A3' : '#737373';
  const primaryTickFill = isDark ? '#F5F5F5' : '#141414';
  const [range, setRange] = useState('all');
  const [customDates, setCustomDates] = useState({ startDate: '', endDate: '' });
  const [appliedCustom, setAppliedCustom] = useState(null);
  const [dateError, setDateError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // Interactive legend visibility state
  const [hiddenSeries, setHiddenSeries] = useState({});

  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  const toggleSeries = useCallback((chartKey, dataKey) => {
    setHiddenSeries((prev) => {
      const id = `${chartKey}:${dataKey}`;
      return { ...prev, [id]: !prev[id] };
    });
  }, []);

  useEffect(() => {
    if (range === 'custom' && !appliedCustom) {
      return undefined;
    }

    let active = true;
    const params =
      range === 'custom' && appliedCustom
        ? {
            range: 'custom',
            startDate: appliedCustom.startDate,
            endDate: appliedCustom.endDate,
          }
        : { range };

    analyticsApi
      .getDashboard(params)
      .then((res) => {
        if (active) {
          setState({ loading: false, data: res.data, error: null });
        }
      })
      .catch((err) => {
        if (active) {
          setState((prev) => ({
            ...prev,
            loading: false,
            error: err.message || 'Failed to load dashboard analytics.',
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [range, appliedCustom, refreshTick]);

  const handleRangeChange = (nextRange) => {
    setDateError('');
    setRange(nextRange);
    if (nextRange !== 'custom') {
      setAppliedCustom(null);
      setState((prev) => ({ ...prev, loading: true, error: null }));
    }
  };

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (!customDates.startDate || !customDates.endDate) {
      setDateError('Select both start and end dates.');
      return;
    }
    if (
      new Date(customDates.endDate).getTime() <
      new Date(customDates.startDate).getTime()
    ) {
      setDateError('End date must be on or after start date.');
      return;
    }
    setDateError('');
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setAppliedCustom({ ...customDates });
  };

  const handleRefresh = () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setRefreshTick((n) => n + 1);
  };

  const kpis = state.data?.kpis;
  const charts = state.data?.charts;
  const kpiInsights = useMemo(
    () => computeKpiInsights(kpis, charts),
    [kpis, charts]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales & Marketing Intelligence Overview"
        description={
          user?.role === ROLES.SALES_REP
            ? 'Showing live MongoDB metrics scoped to your assigned accounts and pipeline.'
            : 'Showing live database-backed ABM engagement, sales pipeline, and campaign performance.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {state.data?.generatedAt ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-ink-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Updated {formatDateTime(state.data.generatedAt)}</span>
              </span>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              loading={state.loading}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh Data
            </Button>
          </div>
        }
      />

      {/* Date Range Filter Bar */}
      <Card className="p-4">
        <form
          onSubmit={handleApplyCustom}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
              <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
              Analytics Period:
            </span>
            <Select
              aria-label="Select analytics date range"
              value={range}
              onChange={(e) => handleRangeChange(e.target.value)}
              className="w-48"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            {range === 'custom' ? (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  aria-label="Custom start date"
                  value={customDates.startDate}
                  onChange={(e) =>
                    setCustomDates((p) => ({ ...p, startDate: e.target.value }))
                  }
                  className="w-38"
                />
                <span className="text-xs text-ink-muted">to</span>
                <Input
                  type="date"
                  aria-label="Custom end date"
                  value={customDates.endDate}
                  onChange={(e) =>
                    setCustomDates((p) => ({ ...p, endDate: e.target.value }))
                  }
                  className="w-38"
                />
                <Button type="submit" size="sm">
                  Apply Range
                </Button>
              </div>
            ) : null}
          </div>

          {dateError ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {dateError}
            </p>
          ) : state.data?.dateRange?.startDate ? (
            <span className="text-xs text-ink-muted tabular-nums">
              Window: {formatDateTime(state.data.dateRange.startDate)} –{' '}
              {formatDateTime(state.data.dateRange.endDate)}
            </span>
          ) : (
            <span className="text-xs text-ink-muted">
              Showing all persisted records
            </span>
          )}
        </form>
      </Card>

      {state.error ? (
        <ErrorState message={state.error} onRetry={handleRefresh} />
      ) : null}

      {state.loading && !kpis ? (
        <>
          <KpiGridSkeleton count={8} />
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartSkeleton />
            <ChartSkeleton />
            <ChartSkeleton />
            <ChartSkeleton />
            <ChartSkeleton />
            <ChartSkeleton />
          </div>
        </>
      ) : kpis ? (
        <section
          aria-label="Key performance indicators"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <StatCard
            label="Total Companies"
            value={kpis.totalCompanies ?? 0}
            subtitle="Active target accounts"
            icon={Building2}
            trendBadge={kpiInsights.totalCompanies?.badge}
            sparkline={kpiInsights.totalCompanies?.sparkline}
          />
          <StatCard
            label="Total Contacts"
            value={kpis.totalContacts ?? 0}
            subtitle="Mapped stakeholders"
            icon={Users}
            trendBadge={kpiInsights.totalContacts?.badge}
          />
          <StatCard
            label="Total Leads"
            value={kpis.totalLeads ?? 0}
            subtitle="Tracked opportunities"
            icon={Target}
            trendBadge={kpiInsights.totalLeads?.badge}
            sparkline={kpiInsights.totalLeads?.sparkline}
          />
          <StatCard
            label="High-Intent Accounts"
            value={kpis.highIntentAccounts ?? 0}
            subtitle="Intent score 70–100"
            icon={Flame}
            trendBadge={kpiInsights.highIntentAccounts?.badge}
            sparkline={kpiInsights.highIntentAccounts?.sparkline}
          />
          <StatCard
            label="Active Campaigns"
            value={kpis.activeCampaigns ?? 0}
            subtitle="Running ABM programs"
            icon={Megaphone}
            trendBadge={kpiInsights.activeCampaigns?.badge}
            sparkline={kpiInsights.activeCampaigns?.sparkline}
          />
          <StatCard
            label="Converted Leads"
            value={kpis.convertedLeads ?? 0}
            subtitle={`Won value: ${formatCompactINR(kpis.convertedRevenue || 0)}`}
            icon={Award}
            trendBadge={kpiInsights.convertedLeads?.badge}
            sparkline={kpiInsights.convertedLeads?.sparkline}
          />
          <StatCard
            label="Conversion Rate"
            value={`${kpis.conversionRate ?? 0}%`}
            subtitle="Converted / total leads"
            icon={Percent}
            trendBadge={kpiInsights.conversionRate?.badge}
            sparkline={kpiInsights.conversionRate?.sparkline}
          />
          <StatCard
            label="Revenue Pipeline"
            value={formatCompactINR(kpis.revenuePipeline || 0)}
            subtitle="Open stage opportunities"
            icon={IndianRupee}
            trendBadge={kpiInsights.revenuePipeline?.badge}
            sparkline={kpiInsights.revenuePipeline?.sparkline}
          />
        </section>
      ) : null}

      {!state.loading && charts ? (
        <>
          {/* Row 1: Leads by Status & Monthly Lead Generation */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-navy">
                  1. Leads by Pipeline Status
                </h2>
                <p className="text-xs text-ink-muted">
                  Distribution of leads across all seven sales stages
                </p>
              </div>
              {charts.leadsByStatus.every((row) => row.count === 0) ? (
                <EmptyState
                  title="No leads in selected period"
                  description="Try widening the date range or creating new opportunities."
                />
              ) : (
                <div
                  className="h-72 w-full"
                  role="img"
                  aria-label="Bar chart of leads by pipeline status"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts.leadsByStatus}
                      margin={{ top: 10, right: 12, left: -12, bottom: 24 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        strokeDasharray="3 3"
                        stroke={gridStroke}
                      />
                      <XAxis
                        dataKey="status"
                        tick={{ fontSize: 11, fill: tickFill }}
                        axisLine={{ stroke: gridStroke }}
                        tickLine={false}
                        angle={-18}
                        textAnchor="end"
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: tickFill }}
                      />
                      <Tooltip
                        cursor={{ fill: gridStroke, opacity: 0.25 }}
                        content={
                          <DashboardTooltip
                            titleFormatter={(lbl) => `Stage: ${lbl}`}
                            rowFormatter={(entry) => ({
                              name: `Value ${formatINR(entry.payload.value || 0)}`,
                              value: `${entry.value} leads`,
                            })}
                          />
                        }
                      />
                      <Bar
                        dataKey="count"
                        name="Leads"
                        maxBarSize={42}
                        radius={[6, 6, 0, 0]}
                        animationDuration={450}
                      >
                        {charts.leadsByStatus.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={
                              LEAD_STAGE_COLORS[entry.status] ||
                              CHART_COLORS.graphite
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-navy">
                  2. Monthly Lead Generation
                </h2>
                <p className="text-xs text-ink-muted">
                  Click legend items to toggle series (UTC calendar months)
                </p>
              </div>
              {charts.monthlyLeadGeneration.length === 0 ? (
                <EmptyState
                  title="No lead generation data in period"
                  description="Leads created during the chosen period will appear here."
                />
              ) : (
                <div
                  className="h-72 w-full"
                  role="img"
                  aria-label="Line chart of monthly lead generation and conversions"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={charts.monthlyLeadGeneration}
                      margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        strokeDasharray="3 3"
                        stroke={gridStroke}
                      />
                      <XAxis
                        dataKey="month"
                        axisLine={{ stroke: gridStroke }}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: tickFill }}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: tickFill }}
                      />
                      <Tooltip
                        content={
                          <DashboardTooltip
                            titleFormatter={(lbl) => `Month: ${lbl}`}
                          />
                        }
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px', cursor: 'pointer', paddingTop: '6px' }}
                        onClick={(e) => toggleSeries('monthly', e.dataKey)}
                      />
                      <Line
                        type="monotone"
                        dataKey="created"
                        name="Leads Created"
                        hide={Boolean(hiddenSeries['monthly:created'])}
                        stroke={CHART_COLORS.teal}
                        strokeWidth={2.5}
                        dot={{ r: 3.5, strokeWidth: 1.5 }}
                        activeDot={{ r: 6 }}
                        animationDuration={450}
                      />
                      <Line
                        type="monotone"
                        dataKey="converted"
                        name="Converted"
                        hide={Boolean(hiddenSeries['monthly:converted'])}
                        stroke={CHART_COLORS.green}
                        strokeWidth={2.5}
                        dot={{ r: 3.5, strokeWidth: 1.5 }}
                        activeDot={{ r: 6 }}
                        animationDuration={450}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Row 2: Companies by Industry & High-Intent Companies */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-navy">
                  3. Companies by Industry Segment
                </h2>
                <p className="text-xs text-ink-muted">
                  Target account breakdown across jewellery B2B verticals
                </p>
              </div>
              {charts.companiesByIndustry.length === 0 ? (
                <EmptyState
                  title="No company segments in period"
                  description="Widen the date range or add target companies."
                />
              ) : (
                <IndustryDonutChart data={charts.companiesByIndustry} />
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-navy">
                    4. High-Intent &amp; Prioritized Companies
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Ranked by backend buying-intent score (0–100)
                  </p>
                </div>
                <Link
                  to="/companies"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View all accounts
                </Link>
              </div>

              {charts.highIntentCompanies.length === 0 ? (
                <EmptyState
                  title="No accounts in period"
                  description="Widen the date range or add website engagement."
                />
              ) : (
                <div className="space-y-3">
                  <HighIntentBarChart
                    data={charts.highIntentCompanies}
                    gridStroke={gridStroke}
                    tickFill={tickFill}
                    primaryTickFill={primaryTickFill}
                  />

                  <ul className="divide-y divide-border border-t border-border pt-2">
                    {charts.highIntentCompanies.slice(0, 3).map((comp) => (
                      <li
                        key={comp._id}
                        className="flex items-center justify-between py-2 text-xs"
                      >
                        <Link
                          to={`/companies/${comp._id}`}
                          className="font-medium text-navy hover:text-primary hover:underline"
                        >
                          {comp.name}
                        </Link>
                        <IntentBadge
                          score={comp.intentScore}
                          level={comp.intentLevel}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>

          {/* Row 3: Campaign Performance & Sales Representative Performance */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-navy">
                    5. Marketing Campaign Performance
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Click legend to toggle metrics (accounts, enquiries, conversions)
                  </p>
                </div>
                {user?.role !== ROLES.SALES_REP ? (
                  <Link
                    to="/campaigns"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Manage campaigns
                  </Link>
                ) : null}
              </div>

              {charts.campaignPerformance.length === 0 ? (
                <EmptyState
                  title="No campaigns in period"
                  description="Create an ABM campaign or select a wider date window."
                />
              ) : (
                <>
                  <div
                    className="h-56 w-full"
                    role="img"
                    aria-label="Grouped bar chart of campaign performance"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={charts.campaignPerformance}
                        margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                      >
                        <CartesianGrid
                          vertical={false}
                          strokeDasharray="3 3"
                          stroke={gridStroke}
                        />
                        <XAxis
                          dataKey="name"
                          axisLine={{ stroke: gridStroke }}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: tickFill }}
                          tickFormatter={(v) =>
                            v.length > 16 ? `${v.slice(0, 15)}…` : v
                          }
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: tickFill }}
                        />
                        <Tooltip
                          cursor={{ fill: gridStroke, opacity: 0.25 }}
                          content={
                            <DashboardTooltip
                              titleFormatter={(_lbl, payload) =>
                                payload?.[0]?.payload?.name
                              }
                            />
                          }
                        />
                        <Legend
                          wrapperStyle={{ fontSize: '12px', cursor: 'pointer', paddingTop: '6px' }}
                          onClick={(e) => toggleSeries('camp', e.dataKey)}
                        />
                        <Bar
                          dataKey="targetedCompanies"
                          name="Targeted Accounts"
                          hide={Boolean(hiddenSeries['camp:targetedCompanies'])}
                          fill={CHART_COLORS.graphite}
                          radius={[5, 5, 0, 0]}
                          animationDuration={450}
                        />
                        <Bar
                          dataKey="enquiries"
                          name="Enquiries"
                          hide={Boolean(hiddenSeries['camp:enquiries'])}
                          fill={CHART_COLORS.teal}
                          radius={[5, 5, 0, 0]}
                          animationDuration={450}
                        />
                        <Bar
                          dataKey="convertedLeads"
                          name="Converted"
                          hide={Boolean(hiddenSeries['camp:convertedLeads'])}
                          fill={CHART_COLORS.green}
                          radius={[5, 5, 0, 0]}
                          animationDuration={450}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-border pt-2">
                    {charts.campaignPerformance.slice(0, 3).map((c) => (
                      <div
                        key={c.campaignId}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="truncate font-medium text-ink">
                          {c.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-ink-muted tabular-nums">
                            {c.conversionRate}% conv.
                          </span>
                          <CampaignStatusBadge status={c.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-navy">
                  6. Sales Representative Performance
                </h2>
                <p className="text-xs text-ink-muted">
                  Assigned opportunities, conversions, and open pipeline by representative
                </p>
              </div>

              {charts.salesRepPerformance.length === 0 ? (
                <EmptyState
                  title="No representative data"
                  description="Assign leads to sales representatives to measure performance."
                />
              ) : (
                <>
                  <div
                    className="h-56 w-full"
                    role="img"
                    aria-label="Bar chart of sales representative lead conversions"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={charts.salesRepPerformance}
                        margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                      >
                        <CartesianGrid
                          vertical={false}
                          strokeDasharray="3 3"
                          stroke={gridStroke}
                        />
                        <XAxis
                          dataKey="name"
                          axisLine={{ stroke: gridStroke }}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: tickFill }}
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: tickFill }}
                        />
                        <Tooltip
                          cursor={{ fill: gridStroke, opacity: 0.25 }}
                          content={
                            <DashboardTooltip
                              titleFormatter={(_lbl, payload) =>
                                `${payload?.[0]?.payload?.name} (${payload?.[0]?.payload?.conversionRate ?? 0}% conv.)`
                              }
                            />
                          }
                        />
                        <Legend
                          wrapperStyle={{ fontSize: '12px', cursor: 'pointer', paddingTop: '6px' }}
                          onClick={(e) => toggleSeries('rep', e.dataKey)}
                        />
                        <Bar
                          dataKey="openLeads"
                          name="Open Pipeline Leads"
                          hide={Boolean(hiddenSeries['rep:openLeads'])}
                          fill={CHART_COLORS.teal}
                          radius={[5, 5, 0, 0]}
                          animationDuration={450}
                        />
                        <Bar
                          dataKey="convertedLeads"
                          name="Converted Leads"
                          hide={Boolean(hiddenSeries['rep:convertedLeads'])}
                          fill={CHART_COLORS.green}
                          radius={[5, 5, 0, 0]}
                          animationDuration={450}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-3 overflow-x-auto border-t border-border pt-2">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-ink-muted">
                          <th className="py-1 font-medium">Representative</th>
                          <th className="py-1 text-right font-medium">
                            Conv. Rate
                          </th>
                          <th className="py-1 text-right font-medium">
                            Open Pipeline
                          </th>
                          <th className="py-1 text-right font-medium">
                            Closed Won
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {charts.salesRepPerformance.map((rep) => (
                          <tr key={rep.repId}>
                            <td className="py-1.5 font-medium text-navy">
                              {rep.name}
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              {rep.conversionRate}%
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              {formatCompactINR(rep.pipelineValue)}
                            </td>
                            <td className="py-1.5 text-right font-medium text-success tabular-nums">
                              {formatCompactINR(rep.wonValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
