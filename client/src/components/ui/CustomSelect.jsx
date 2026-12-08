import {
  Children,
  Fragment,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

function flattenOptionChildren(children, acc = []) {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      flattenOptionChildren(child.props.children, acc);
      return;
    }
    if (child.type === 'option') {
      const labelText =
        typeof child.props.children === 'string' ||
        typeof child.props.children === 'number'
          ? String(child.props.children)
          : Children.toArray(child.props.children)
              .map((c) => (typeof c === 'string' || typeof c === 'number' ? c : ''))
              .join('')
              .trim();
      acc.push({
        value: String(child.props.value ?? labelText),
        label: labelText || String(child.props.value ?? ''),
        disabled: Boolean(child.props.disabled),
      });
    }
  });
  return acc;
}

function getOptionIndex(options, val) {
  return options.findIndex((o) => o.value === String(val ?? ''));
}

function findNextEnabledIndex(options, start, step) {
  if (!options.length) return -1;
  let idx = start;
  for (let i = 0; i < options.length; i += 1) {
    idx = (idx + step + options.length) % options.length;
    if (!options[idx].disabled) return idx;
  }
  return -1;
}

const SIZE_CLASSES = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3 text-sm',
  lg: 'h-10 px-3.5 text-sm',
};

export const CustomSelect = forwardRef(function CustomSelect(
  {
    id,
    name,
    value,
    defaultValue = '',
    onChange,
    onBlur,
    disabled = false,
    error,
    placeholder = 'Select...',
    size = 'md',
    options: propOptions,
    children,
    className = '',
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  },
  forwardedRef
) {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;

  const options = useMemo(() => {
    if (Array.isArray(propOptions)) {
      return propOptions.map((o) => ({
        value: String(o.value ?? ''),
        label: String(o.label ?? o.value ?? ''),
        disabled: Boolean(o.disabled),
      }));
    }
    return flattenOptionChildren(children);
  }, [propOptions, children]);

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(() =>
    String(defaultValue ?? options[0]?.value ?? '')
  );
  const selectedValue = isControlled ? String(value ?? '') : internalValue;

  const selectedOption =
    options.find((o) => o.value === selectedValue) || null;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const setTriggerRef = useCallback(
    (node) => {
      triggerRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    const minWidth = Math.max(rect.width, 180);
    const maxWidth = Math.min(360, window.innerWidth - 16);
    const width = Math.min(Math.max(minWidth, rect.width), maxWidth);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    return openUpward
      ? {
          position: 'fixed',
          left,
          bottom: window.innerHeight - rect.top + 6,
          width,
        }
      : {
          position: 'fixed',
          left,
          top: rect.bottom + 6,
          width,
        };
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const currentIdx = getOptionIndex(options, selectedValue);
    const fallbackIdx = options.findIndex((o) => !o.disabled);
    setActiveIndex(currentIdx >= 0 && !options[currentIdx]?.disabled ? currentIdx : fallbackIdx);
    setMenuStyle(computePosition());
    setOpen(true);
  }, [disabled, options, selectedValue, computePosition]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
    if (onBlur) {
      onBlur({ target: { name, value: selectedValue } });
    }
  }, [onBlur, name, selectedValue]);

  const commitSelection = useCallback(
    (opt) => {
      if (!opt || opt.disabled) return;
      if (!isControlled) {
        setInternalValue(opt.value);
      }
      if (onChange) {
        onChange({
          target: { name, value: opt.value },
          currentTarget: { name, value: opt.value },
        });
      }
      setOpen(false);
      setActiveIndex(-1);
      triggerRef.current?.focus();
    },
    [isControlled, onChange, name]
  );

  useEffect(() => {
    if (!open) return undefined;

    const handleOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      closeMenu();
    };

    const handleReposition = () => {
      setMenuStyle(computePosition());
    };

    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, closeMenu, computePosition]);

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        const next = findNextEnabledIndex(
          options,
          activeIndex < 0 ? -1 : activeIndex,
          1
        );
        if (next >= 0) setActiveIndex(next);
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        const prev = findNextEnabledIndex(
          options,
          activeIndex < 0 ? 0 : activeIndex,
          -1
        );
        if (prev >= 0) setActiveIndex(prev);
        break;
      }
      case 'Home': {
        event.preventDefault();
        const first = options.findIndex((o) => !o.disabled);
        if (first >= 0) setActiveIndex(first);
        break;
      }
      case 'End': {
        event.preventDefault();
        for (let i = options.length - 1; i >= 0; i -= 1) {
          if (!options[i].disabled) {
            setActiveIndex(i);
            break;
          }
        }
        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (activeIndex >= 0 && options[activeIndex]) {
          commitSelection(options[activeIndex]);
        } else {
          closeMenu();
        }
        break;
      }
      case 'Tab': {
        closeMenu();
        break;
      }
      default:
        break;
    }
  };

  const menuContent = open ? (
    <div
      ref={menuRef}
      id={listboxId}
      role="listbox"
      aria-label={ariaLabel || 'Options'}
      aria-activedescendant={
        activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
      }
      style={menuStyle || undefined}
      className="z-[9999] max-h-64 overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-xl animate-[dropdownIn_140ms_ease-out] dark:border-[#303030] dark:bg-[#191919]"
    >
      {options.length === 0 ? (
        <div className="px-3 py-2 text-xs text-ink-muted">No options</div>
      ) : (
        options.map((opt, idx) => {
          const isSelected = opt.value === selectedValue;
          const isActive = idx === activeIndex;
          return (
            <button
              key={`${opt.value}-${idx}`}
              id={`${listboxId}-opt-${idx}`}
              type="button"
              role="option"
              aria-selected={isSelected}
              aria-disabled={opt.disabled || undefined}
              disabled={opt.disabled}
              onMouseEnter={() => {
                if (!opt.disabled) setActiveIndex(idx);
              }}
              onClick={() => commitSelection(opt)}
              className={cn(
                'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                isSelected
                  ? 'bg-emerald-500/10 font-medium text-ink dark:bg-[#242424]'
                  : isActive
                    ? 'bg-surface-muted text-ink dark:bg-[#242424]'
                    : 'text-ink hover:bg-surface-muted dark:hover:bg-[#242424]',
                opt.disabled && 'cursor-not-allowed opacity-45 hover:bg-transparent'
              )}
            >
              <span className="truncate">{opt.label}</span>
              {isSelected ? (
                <Check
                  className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-[#22C55E]"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })
      )}
    </div>
  ) : null;

  return (
    <div className={cn('relative inline-block w-full', className)}>
      <button
        ref={setTriggerRef}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        aria-invalid={Boolean(error)}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={cn(
          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-border bg-surface text-left text-ink shadow-2xs transition-colors hover:border-secondary/60 focus-visible:border-[#22C55E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E]/30 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-65',
          SIZE_CLASSES[size] || SIZE_CLASSES.md,
          open && 'border-[#22C55E] ring-2 ring-[#22C55E]/25',
          error ? 'border-danger focus-visible:border-danger focus-visible:ring-danger/25' : ''
        )}
      >
        <span
          className={cn(
            'truncate',
            !selectedOption && 'text-ink-muted'
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200',
            open && 'rotate-180 text-emerald-600 dark:text-[#22C55E]'
          )}
          aria-hidden="true"
        />
      </button>

      {typeof document !== 'undefined' && menuContent
        ? createPortal(menuContent, document.body)
        : menuContent}
    </div>
  );
});
