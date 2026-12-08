import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/providers/ThemeProvider';
import { cn } from '@/lib/cn';

export function ThemeToggle({ showLabel = false, className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-secondary transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        !showLabel && 'w-9 px-0',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-ink" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-secondary" aria-hidden="true" />
      )}
      {showLabel ? <span>{isDark ? 'Light' : 'Dark'}</span> : null}
    </button>
  );
}
