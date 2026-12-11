import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { ensureGsapRegistered, prefersReducedMotion } from './gsapConfig';

const VARIANTS = {
  primary:
    'bg-primary text-primary-contrast hover:bg-primary-hover border border-transparent shadow-sm',
  secondary:
    'bg-surface text-ink hover:bg-surface-muted border border-border shadow-2xs',
  ghost:
    'bg-transparent text-ink hover:bg-surface-muted border border-border/80',
  accent:
    'bg-secondary text-primary-contrast hover:bg-primary border border-transparent shadow-sm',
};

const SIZES = {
  sm: 'h-9 px-4 text-xs gap-1.5',
  md: 'h-11 px-6 text-sm gap-2',
  lg: 'h-12 px-7 text-sm gap-2.5',
};

/**
 * Magnetic interactive button using GSAP quickTo for silky cursor tracking
 * and independent counter-parallax on its inner label.
 */
export function MagneticButton({
  to,
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  strength = 0.28,
  className = '',
  children,
  'data-cursor': dataCursor = 'pointer',
  ...props
}) {
  const rootRef = useRef(null);
  const textRef = useRef(null);

  const handleMouseMove = (event) => {
    if (prefersReducedMotion()) return;
    const el = rootRef.current;
    const label = textRef.current;
    if (!el || !label) return;

    const gsap = ensureGsapRegistered();
    const rect = el.getBoundingClientRect();
    const relX = event.clientX - (rect.left + rect.width / 2);
    const relY = event.clientY - (rect.top + rect.height / 2);

    gsap.to(el, {
      x: relX * strength,
      y: relY * strength,
      duration: 0.35,
      ease: 'power3.out',
      overwrite: 'auto',
    });

    gsap.to(label, {
      x: relX * strength * 0.45,
      y: relY * strength * 0.45,
      duration: 0.35,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const handleMouseLeave = () => {
    const el = rootRef.current;
    const label = textRef.current;
    if (!el || !label) return;

    const gsap = ensureGsapRegistered();
    gsap.to([el, label], {
      x: 0,
      y: 0,
      duration: 0.5,
      ease: 'elastic.out(1, 0.45)',
      overwrite: 'auto',
    });
  };

  const sharedClasses = cn(
    'relative inline-flex cursor-pointer items-center justify-center rounded-full font-semibold tracking-tight transition-colors duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 active:scale-[0.97]',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className
  );

  const content = (
    <span
      ref={textRef}
      className="relative inline-flex items-center justify-center gap-2 will-change-transform"
    >
      {children}
    </span>
  );

  if (to) {
    return (
      <Link
        ref={rootRef}
        to={to}
        data-cursor={dataCursor}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={sharedClasses}
        {...props}
      >
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a
        ref={rootRef}
        href={href}
        data-cursor={dataCursor}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={sharedClasses}
        {...props}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={rootRef}
      type={type}
      onClick={onClick}
      data-cursor={dataCursor}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={sharedClasses}
      {...props}
    >
      {content}
    </button>
  );
}
