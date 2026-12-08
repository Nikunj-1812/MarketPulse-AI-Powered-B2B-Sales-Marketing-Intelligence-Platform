import { useEffect, useRef, useState } from 'react';
import { Columns3, Check, ChevronDown, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export function ColumnVisibilityMenu({ columns, visibleKeys, onToggle }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'rounded-[10px]',
          open && 'border-[#22C55E] ring-2 ring-[#22C55E]/25'
        )}
      >
        <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Columns</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-ink-muted transition-transform duration-200',
            open && 'rotate-180 text-emerald-600 dark:text-[#22C55E]'
          )}
          aria-hidden="true"
        />
      </Button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1.5 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-xl animate-[dropdownIn_140ms_ease-out] dark:border-[#303030] dark:bg-[#191919]"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted">
            Toggle Table Columns
          </div>
          {columns.map((col) => {
            const visible = visibleKeys.includes(col.key);
            const isLocked = Boolean(col.locked);
            return (
              <button
                key={col.key}
                type="button"
                role="menuitemcheckbox"
                aria-checked={visible}
                disabled={isLocked}
                onClick={() => onToggle(col.key)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#242424]',
                  visible ? 'bg-emerald-500/10 text-ink dark:bg-[#242424]' : 'text-ink'
                )}
              >
                <span>{col.label}</span>
                {visible ? (
                  <Check
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-[#22C55E]"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function BulkActionBar({ selectedCount, onClear, children }) {
  if (!selectedCount) return null;

  return (
    <div
      role="region"
      aria-label="Bulk row actions"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-primary-soft px-4 py-2.5 text-xs"
    >
      <div className="flex items-center gap-2.5">
        <span className="font-semibold text-navy tabular-nums">
          {selectedCount} {selectedCount === 1 ? 'row' : 'rows'} selected
        </span>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-medium text-secondary hover:bg-surface hover:text-ink"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Clear
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
