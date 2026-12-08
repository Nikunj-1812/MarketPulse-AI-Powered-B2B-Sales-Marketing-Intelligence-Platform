import { useId } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/cn';

const TREND_TONES = {
  green:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
  teal:
    'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300',
  amber:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300',
  red:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300',
  neutral: 'border-border bg-surface-muted text-secondary',
};

export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface shadow-2xs transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  trendBadge = null,
  sparkline = null,
}) {
  const gradId = useId().replace(/:/g, '');
  const hasSparkline = Array.isArray(sparkline?.data) && sparkline.data.length >= 2;
  const chartPoints = hasSparkline
    ? sparkline.data.map((v, i) => ({ idx: i, val: Number(v) || 0 }))
    : [];
  const strokeColor = sparkline?.color || '#14B8A6';

  return (
    <Card className="p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-ink-muted">{label}</p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-semibold tracking-tight text-navy tabular-nums">
              {value}
            </p>
            {trendBadge?.label ? (
              <span
                className={cn(
                  'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                  TREND_TONES[trendBadge.tone] || TREND_TONES.neutral
                )}
              >
                {trendBadge.label}
              </span>
            ) : null}
          </div>
        </div>
        {Icon ? (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-navy">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-2">
        {subtitle ? (
          <p className="truncate text-xs text-ink-muted">{subtitle}</p>
        ) : (
          <span />
        )}

        {hasSparkline ? (
          <div
            className="h-8 w-20 shrink-0"
            aria-label={sparkline.label || `${label} trend`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartPoints}
                margin={{ top: 2, right: 2, left: 2, bottom: 2 }}
              >
                <defs>
                  <linearGradient id={`spark-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="val"
                  stroke={strokeColor}
                  strokeWidth={1.75}
                  fill={`url(#spark-${gradId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
