import { forwardRef } from 'react';
import { useController } from 'react-hook-form';
import { cn } from '@/lib/cn';
import { CustomSelect } from './CustomSelect';

const baseControlClasses =
  'w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors focus-visible:border-[#22C55E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E]/30 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70';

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

export const Select = CustomSelect;

export function ControlledSelect({ control, name, rules, ...selectProps }) {
  const { field, fieldState } = useController({ name, control, rules });
  return (
    <CustomSelect
      {...selectProps}
      name={field.name}
      value={field.value ?? ''}
      onChange={(e) => field.onChange(e.target.value)}
      onBlur={field.onBlur}
      error={selectProps.error ?? fieldState.error?.message}
    />
  );
}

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
