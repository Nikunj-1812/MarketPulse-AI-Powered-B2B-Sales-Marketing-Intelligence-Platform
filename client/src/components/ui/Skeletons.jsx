import { BrandLogo } from './BrandLogo';
import { Card } from './Card';
import { Skeleton } from './FeedbackStates';

export function BrandedLoadingScreen({
  title = 'MarketPulse',
  subtitle = 'Preparing your B2B sales & marketing workspace...',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading MarketPulse workspace"
      className="flex min-h-screen flex-col items-center justify-center bg-app-bg px-4"
    >
      <div className="flex flex-col items-center text-center">
        <BrandLogo size="lg" />
        <h1 className="mt-4 text-lg font-semibold tracking-tight text-navy">
          {title}
        </h1>
        <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
        <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}

export function KpiGridSkeleton({ count = 8 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading KPI cards"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-3 h-7 w-20" />
              <Skeleton className="mt-2 h-3 w-32" />
            </div>
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ChartSkeleton({ heightClass = 'h-72' }) {
  return (
    <Card className="p-5" aria-busy="true" aria-label="Loading chart">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="mt-2 h-3 w-64" />
      <Skeleton className={`mt-4 w-full rounded-lg ${heightClass}`} />
    </Card>
  );
}

export function CardGridSkeleton({ count = 4 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading cards"
      className="grid gap-4 sm:grid-cols-2"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} className="p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-56" />
          <Skeleton className="mt-4 h-3 w-28" />
        </Card>
      ))}
    </div>
  );
}

export function NotificationListSkeleton({ count = 5 }) {
  return (
    <Card className="divide-y divide-border" aria-busy="true" aria-label="Loading notifications">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex items-start justify-between gap-4 p-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-3 w-full max-w-lg" />
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      ))}
    </Card>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-12" aria-busy="true" aria-label="Loading profile">
      <Card className="space-y-4 p-6 lg:col-span-7">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-9 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
        <Skeleton className="h-9 w-full" />
      </Card>
      <Card className="space-y-4 p-6 lg:col-span-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </Card>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading account details">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-8 w-40 rounded-lg" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 p-6 lg:col-span-8">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-4 w-56" />
          <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </Card>
        <Card className="space-y-4 p-6 lg:col-span-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-2.5 w-full rounded-full" />
        </Card>
      </div>
      <Card className="p-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="mt-4 h-52 w-full" />
      </Card>
    </div>
  );
}
