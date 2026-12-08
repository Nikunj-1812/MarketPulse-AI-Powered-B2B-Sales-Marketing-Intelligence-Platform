import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { cn } from '@/lib/cn';

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function DateRangePicker({
  startDate,
  endDate,
  open,
  onOpenChange,
  onApply,
  onCancel,
}) {
  const [draftStart, setDraftStart] = useState(startDate || '');
  const [draftEnd, setDraftEnd] = useState(endDate || '');
  const [error, setError] = useState('');
  const [panelStyle, setPanelStyle] = useState(null);

  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const computePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    return {
      position: 'fixed',
      top: rect.bottom + 6,
      left,
      width,
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const rafId = window.requestAnimationFrame(() => {
      setPanelStyle(computePos());
    });

    const handleOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        panelRef.current?.contains(event.target)
      ) {
        return;
      }
      onOpenChange(false);
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onOpenChange(false);
      }
    };

    const handleReposition = () => {
      setPanelStyle(computePos());
    };

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, onOpenChange, computePos]);

  const handleOpenClick = () => {
    const next = !open;
    if (next) {
      setDraftStart(startDate || '');
      setDraftEnd(endDate || '');
      setError('');
      setPanelStyle(computePos());
    }
    onOpenChange(next);
  };

  const handleApplyClick = (e) => {
    e.preventDefault();
    if (!draftStart || !draftEnd) {
      setError('Select both start and end dates.');
      return;
    }
    if (new Date(draftEnd).getTime() < new Date(draftStart).getTime()) {
      setError('End date must be on or after start date.');
      return;
    }
    setError('');
    onApply({ startDate: draftStart, endDate: draftEnd });
  };

  const handleCancelClick = () => {
    setError('');
    onCancel();
  };

  const hasApplied = Boolean(startDate && endDate);
  const labelText = hasApplied
    ? `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`
    : 'Pick start & end dates';

  const popover = open ? (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Custom date range picker"
      style={panelStyle || undefined}
      className="z-[9999] rounded-xl border border-border bg-surface p-4 shadow-xl animate-[dropdownIn_140ms_ease-out] dark:border-[#303030] dark:bg-[#191919]"
    >
      <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-navy">
          <Calendar
            className="h-4 w-4 text-emerald-600 dark:text-[#22C55E]"
            aria-hidden="true"
          />
          <span>Custom Date Range</span>
        </div>
        <button
          type="button"
          onClick={handleCancelClick}
          aria-label="Close date range picker"
          className="cursor-pointer rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleApplyClick} className="space-y-3">
        <div className="space-y-1">
          <label
            htmlFor="custom-range-start"
            className="block text-xs font-medium text-secondary"
          >
            Start Date
          </label>
          <Input
            id="custom-range-start"
            type="date"
            aria-label="Custom start date"
            value={draftStart}
            onChange={(e) => {
              setDraftStart(e.target.value);
              setError('');
            }}
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="custom-range-end"
            className="block text-xs font-medium text-secondary"
          >
            End Date
          </label>
          <Input
            id="custom-range-end"
            type="date"
            aria-label="Custom end date"
            value={draftEnd}
            onChange={(e) => {
              setDraftEnd(e.target.value);
              setError('');
            }}
          />
        </div>

        {error ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCancelClick}
          >
            Cancel
          </Button>
          <button
            type="submit"
            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E] dark:bg-[#22C55E] dark:text-[#101010] dark:hover:bg-emerald-400"
          >
            Apply Range
          </button>
        </div>
      </form>
    </div>
  ) : null;

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpenClick}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          'inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-surface px-3 text-xs font-medium text-ink shadow-2xs transition-colors hover:border-secondary/60 focus-visible:border-[#22C55E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E]/30',
          open && 'border-[#22C55E] ring-2 ring-[#22C55E]/25'
        )}
      >
        <Calendar
          className="h-3.5 w-3.5 text-emerald-600 dark:text-[#22C55E]"
          aria-hidden="true"
        />
        <span className={cn(!hasApplied && 'text-ink-muted')}>{labelText}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-ink-muted transition-transform duration-200',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {typeof document !== 'undefined' && popover
        ? createPortal(popover, document.body)
        : popover}
    </div>
  );
}
