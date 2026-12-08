import { forwardRef } from 'react';
import { cn } from '@/lib/cn';

const baseControlClasses =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70';

export const Input = forwardRef(function Input(
  { className = '', error, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      aria-invalid={Boolean(error)}
      className={cn(
        baseControlClasses,
        'h-9',
        error ? 'border-danger focus-visible:border-danger focus-visible:ring-danger/25' : '',
        className
      )}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select(
  { className = '', error, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      aria-invalid={Boolean(error)}
      className={cn(
        baseControlClasses,
        'h-9 pr-8',
        error ? 'border-danger focus-visible:border-danger focus-visible:ring-danger/25' : '',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea(
  { className = '', error, rows = 3, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={Boolean(error)}
      className={cn(
        baseControlClasses,
        error ? 'border-danger focus-visible:border-danger focus-visible:ring-danger/25' : '',
        className
      )}
      {...props}
    />
  );
});

export function FormField({
  id,
  label,
  required = false,
  hint = '',
  error = '',
  children,
  className = '',
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <label htmlFor={id} className="block text-xs font-medium text-secondary">
          {label}
          {required ? (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="ml-1 text-[11px] font-normal text-ink-muted">
              (optional)
            </span>
          )}
        </label>
      ) : null}
      {children}
      {hint && !error ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
