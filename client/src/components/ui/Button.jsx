import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

const VARIANTS = {
  primary:
    'bg-primary text-primary-contrast hover:bg-primary-hover border border-transparent shadow-xs',
  secondary:
    'bg-surface text-ink hover:bg-surface-muted border border-border shadow-2xs',
  ghost: 'bg-transparent text-secondary hover:bg-surface-muted hover:text-ink',
  danger:
    'bg-red-700 text-white hover:bg-red-800 border border-transparent shadow-xs dark:bg-red-600 dark:hover:bg-red-500',
  outlineDanger:
    'bg-surface text-danger hover:bg-danger-bg border border-red-200 dark:border-red-900/60',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-10 px-5 text-sm gap-2',
};

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
