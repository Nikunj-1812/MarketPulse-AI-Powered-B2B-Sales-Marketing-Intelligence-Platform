import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS } from '@/lib/constants';
import { formatCompactINR } from '@/lib/formatters';

const INDUSTRY_PALETTE = [
  CHART_COLORS.teal,
  CHART_COLORS.green,
  CHART_COLORS.amber,
  CHART_COLORS.graphite,
  CHART_COLORS.silver,
  CHART_COLORS.red,
];

export function DashboardTooltip({
  active,
  payload,
  label,
  titleFormatter,
  rowFormatter,
}) {
  if (!active || !payload?.length) return null;

  const title = titleFormatter ? titleFormatter(label, payload) : label;

  return (
    <div className="min-w-[170px] rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink shadow-md">
      {title ? (
        <div className="mb-1.5 border-b border-border pb-1 font-semibold text-navy">
          {title}
        </div>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const formatted = rowFormatter
            ? rowFormatter(entry)
            : { name: entry.name, value: entry.value };
          return (
            <div
              key={`${entry.dataKey || entry.name}-${idx}`}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-secondary">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: entry.color || entry.payload?.fill || CHART_COLORS.teal,
                  }}
                />
                <span>{formatted.name}</span>
              </span>
              <span className="font-semibold text-navy tabular-nums">
                {formatted.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function IndustryDonutChart({ data = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const enriched = useMemo(() => {
    const total = data.reduce((sum, item) => sum + (item.count || 0), 0);
    return {
      total,
      items: data.map((item, idx) => ({
        ...item,
        color: INDUSTRY_PALETTE[idx % INDUSTRY_PALETTE.length],
        pct: total > 0 ? Number(((item.count / total) * 100).toFixed(1)) : 0,
      })),
    };
  }, [data]);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div
        className="relative h-60 w-60 shrink-0"
        role="img"
        aria-label="Donut chart of companies grouped by industry segment"
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={enriched.items}
              dataKey="count"
              nameKey="industry"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={88}
              paddingAngle={3}
              stroke="none"
              label={false}
              labelLine={false}
              animationDuration={450}
              onMouseEnter={(_, idx) => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {enriched.items.map((item, idx) => (
                <Cell
                  key={item.industry}
                  fill={item.color}
                  opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.4}
                  style={{ transition: 'opacity 180ms ease' }}
                />
              ))}
            </Pie>
            <Tooltip
              content={
                <DashboardTooltip
                  titleFormatter={(_lbl, payload) => payload?.[0]?.payload?.industry}
                  rowFormatter={(entry) => ({
                    name: `Share (${entry.payload.pct}%) · Avg ${entry.payload.avgIntentScore} intent`,
                    value: `${entry.value} accounts`,
                  })}
                />
              }
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center total counter inside donut hole */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tracking-tight text-navy tabular-nums">
            {enriched.total}
          </span>
          <span className="text-[11px] font-medium text-ink-muted">
            Companies
          </span>
        </div>
      </div>

      {/* Non-overlapping clean legend with counts and percentages */}
      <ul className="w-full flex-1 space-y-2 text-xs">
        {enriched.items.map((item, idx) => {
          const isHighlighted = hoveredIdx === idx;
          return (
            <li
              key={item.industry}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex cursor-default items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-colors ${
                isHighlighted
                  ? 'border-border bg-surface-muted'
                  : 'border-transparent bg-surface-muted/40 hover:bg-surface-muted'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-navy">
                  {item.industry}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 tabular-nums">
                <span className="font-semibold text-navy">{item.count}</span>
                <span className="w-11 text-right text-ink-muted">
                  ({item.pct}%)
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function HighIntentBarChart({
  data = [],
  gridStroke,
  tickFill,
  primaryTickFill,
}) {
  const sorted = useMemo(
    () =>
      [...data]
        .sort((a, b) => (b.intentScore || 0) - (a.intentScore || 0))
        .slice(0, 6),
    [data]
  );

  const getIntentColor = (score) => {
    if (score >= 70) return CHART_COLORS.green;
    if (score >= 40) return CHART_COLORS.amber;
    return CHART_COLORS.graphite;
  };

  return (
    <div
      className="h-64 w-full"
      role="img"
      aria-label="Horizontal bar chart of top companies sorted by intent score descending"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={sorted}
          layout="vertical"
          margin={{ top: 6, right: 44, left: 10, bottom: 6 }}
          barCategoryGap="22%"
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke={gridStroke}
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: tickFill }}
            axisLine={{ stroke: gridStroke }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={158}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: primaryTickFill }}
            tickFormatter={(v) => (v.length > 21 ? `${v.slice(0, 20)}…` : v)}
          />
          <Tooltip
            cursor={{ fill: gridStroke, opacity: 0.25 }}
            content={
              <DashboardTooltip
                titleFormatter={(_lbl, payload) => payload?.[0]?.payload?.name}
                rowFormatter={(entry) => ({
                  name: `${entry.payload.intentLevel || ''} Intent · ${entry.payload.location || ''}`,
                  value: `${entry.value} / 100`,
                })}
              />
            }
          />
          <Bar
            dataKey="intentScore"
            name="Intent Score"
            barSize={18}
            radius={[0, 6, 6, 0]}
            animationDuration={450}
          >
            {sorted.map((c) => (
              <Cell key={c._id} fill={getIntentColor(c.intentScore || 0)} />
            ))}
            <LabelList
              dataKey="intentScore"
              position="right"
              fill={primaryTickFill}
              fontSize={11}
              fontWeight={600}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Computes real percentage badges and sparkline arrays directly from API kpis & charts.
 * Never invents placeholder metrics.
 */
export function computeKpiInsights(kpis, charts) {
  if (!kpis || !charts) return {};

  const monthly = charts.monthlyLeadGeneration || [];
  const leadCreatedSeries = monthly.map((m) => m.created || 0);
  const convertedSeries = monthly.map((m) => m.converted || 0);
  const convRateSeries = monthly.map((m) =>
    m.created > 0 ? Number(((m.converted / m.created) * 100).toFixed(1)) : 0
  );

  // Month-over-month delta only when two sequential months exist with non-zero prior baseline
  let leadTrend = null;
  if (monthly.length >= 2) {
    const prev = monthly[monthly.length - 2].created || 0;
    const curr = monthly[monthly.length - 1].created || 0;
    if (prev > 0) {
      const pct = Math.round(((curr - prev) / prev) * 100);
      leadTrend = {
        label: `${pct >= 0 ? '+' : ''}${pct}% MoM`,
        tone: pct > 0 ? 'green' : pct < 0 ? 'red' : 'neutral',
      };
    }
  }

  const highIntentShare =
    kpis.totalCompanies > 0
      ? Math.round((kpis.highIntentAccounts / kpis.totalCompanies) * 100)
      : 0;

  const totalDealValue = (kpis.revenuePipeline || 0) + (kpis.convertedRevenue || 0);
  const wonShare =
    totalDealValue > 0
      ? Math.round(((kpis.convertedRevenue || 0) / totalDealValue) * 100)
      : 0;

  const openStageValues = (charts.leadsByStatus || [])
    .filter((s) => !['Converted', 'Lost'].includes(s.status))
    .map((s) => s.value || 0);

  const avgContactsPerCompany =
    kpis.totalCompanies > 0
      ? (kpis.totalContacts / kpis.totalCompanies).toFixed(1)
      : '0.0';

  return {
    totalCompanies: {
      badge: {
        label: `${(charts.companiesByIndustry || []).length} verticals`,
        tone: 'teal',
      },
      sparkline: {
        data: (charts.companiesByIndustry || []).map((i) => i.count || 0),
        color: CHART_COLORS.teal,
      },
    },
    totalContacts: {
      badge: {
        label: `${avgContactsPerCompany} / acct`,
        tone: 'neutral',
      },
    },
    totalLeads: {
      badge: leadTrend,
      sparkline: {
        data: leadCreatedSeries,
        color: CHART_COLORS.teal,
      },
    },
    highIntentAccounts: {
      badge: {
        label: `${highIntentShare}% of total`,
        tone: highIntentShare >= 30 ? 'green' : 'amber',
      },
      sparkline: {
        data: [...(charts.highIntentCompanies || [])]
          .sort((a, b) => (a.intentScore || 0) - (b.intentScore || 0))
          .map((c) => c.intentScore || 0),
        color: CHART_COLORS.green,
      },
    },
    activeCampaigns: {
      badge: {
        label: `${(charts.campaignPerformance || []).length} tracked`,
        tone: 'teal',
      },
      sparkline: {
        data: (charts.campaignPerformance || []).map((c) => c.conversionRate || 0),
        color: CHART_COLORS.teal,
      },
    },
    convertedLeads: {
      badge: {
        label: `${kpis.conversionRate ?? 0}% won`,
        tone: 'green',
      },
      sparkline: {
        data: convertedSeries,
        color: CHART_COLORS.green,
      },
    },
    conversionRate: {
      badge: {
        label: `${kpis.convertedLeads ?? 0}/${kpis.totalLeads ?? 0}`,
        tone: (kpis.conversionRate || 0) >= 25 ? 'green' : 'amber',
      },
      sparkline: {
        data: convRateSeries,
        color: CHART_COLORS.green,
      },
    },
    revenuePipeline: {
      badge: {
        label: `${wonShare}% won share`,
        tone: 'amber',
        title: `Won: ${formatCompactINR(kpis.convertedRevenue || 0)}`,
      },
      sparkline: {
        data: openStageValues,
        color: CHART_COLORS.amber,
      },
    },
  };
}
