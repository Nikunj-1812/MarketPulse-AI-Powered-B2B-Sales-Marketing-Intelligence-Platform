import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Minus,
  Shield,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/cn';

export function Badge({ className = '', children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        className
      )}
    >
      {children}
    </span>
  );
}

export function IntentBadge({ score = 0, level, showScore = true }) {
  const resolvedLevel =
    level || (score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low');

  if (resolvedLevel === 'High') {
    return (
      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
        <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="tabular-nums">
          {showScore ? `${score} · High Intent` : 'High Intent'}
        </span>
      </Badge>
    );
  }

  if (resolvedLevel === 'Medium') {
    return (
      <Badge className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
        <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="tabular-nums">
          {showScore ? `${score} · Medium Intent` : 'Medium Intent'}
        </span>
      </Badge>
    );
  }

  return (
    <Badge className="border-border bg-surface-muted text-secondary">
      <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="tabular-nums">
        {showScore ? `${score} · Low Intent` : 'Low Intent'}
      </span>
    </Badge>
  );
}

const LEAD_STATUS_STYLES = {
  New: { cls: 'border-border bg-surface-muted text-ink', Icon: Circle },
  Contacted: {
    cls: 'border-neutral-300 bg-neutral-100 text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200',
    Icon: Clock,
  },
  Qualified: {
    cls: 'border-neutral-400 bg-neutral-200 text-neutral-900 dark:border-neutral-600 dark:bg-neutral-700 dark:text-neutral-100',
    Icon: TrendingUp,
  },
  Proposal: {
    cls: 'border-neutral-800 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-neutral-200 dark:text-neutral-900',
    Icon: TrendingUp,
  },
  Negotiation: {
    cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300',
    Icon: Clock,
  },
  Converted: {
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    Icon: CheckCircle2,
  },
  Lost: {
    cls: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300',
    Icon: XCircle,
  },
};

export function LeadStatusBadge({ status }) {
  const cfg = LEAD_STATUS_STYLES[status] || LEAD_STATUS_STYLES.New;
  const Icon = cfg.Icon;
  return (
    <Badge className={cfg.cls}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}

export function CompanyStatusBadge({ status }) {
  const styles = {
    Prospect: 'border-border bg-surface-muted text-ink',
    Customer:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    Inactive: 'border-border bg-surface text-ink-muted',
  };
  return (
    <Badge className={styles[status] || styles.Prospect}>
      <span>{status}</span>
    </Badge>
  );
}

export function CampaignStatusBadge({ status }) {
  const map = {
    Draft: { cls: 'border-border bg-surface-muted text-secondary', Icon: Circle },
    Active: {
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
      Icon: TrendingUp,
    },
    Completed: {
      cls: 'border-neutral-300 bg-neutral-100 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100',
      Icon: CheckCircle2,
    },
  };
  const cfg = map[status] || map.Draft;
  const Icon = cfg.Icon;
  return (
    <Badge className={cfg.cls}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}

export function TaskStatusBadge({ status }) {
  const map = {
    Pending: { cls: 'border-border bg-surface-muted text-secondary', Icon: Clock },
    'In Progress': {
      cls: 'border-neutral-300 bg-neutral-100 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100',
      Icon: TrendingUp,
    },
    Completed: {
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
      Icon: CheckCircle2,
    },
    Overdue: {
      cls: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300',
      Icon: AlertTriangle,
    },
  };
  const cfg = map[status] || map.Pending;
  const Icon = cfg.Icon;
  return (
    <Badge className={cfg.cls}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}

export function RoleBadge({ role }) {
  return (
    <Badge className="border-border bg-surface-muted text-ink">
      <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{role}</span>
    </Badge>
  );
}
