import { useEffect, useRef } from 'react';
import { ensureGsapRegistered, prefersReducedMotion } from './gsapConfig';

/**
 * Minimal desktop-only GSAP follower cursor ring that expands gently on interactive targets.
 * Completely hidden on touch devices and under prefers-reduced-motion.
 */
export function CustomCursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      prefersReducedMotion() ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return undefined;
    }

    const gsap = ensureGsapRegistered();
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return undefined;

    const xToRing = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3.out' });
    const yToRing = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3.out' });
    const xToDot = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3.out' });
    const yToDot = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3.out' });

    let revealed = false;

    const handleMove = (e) => {
      if (!revealed) {
        revealed = true;
        gsap.to([ring, dot], { opacity: 1, duration: 0.2 });
      }
      xToRing(e.clientX);
      yToRing(e.clientY);
      xToDot(e.clientX);
      yToDot(e.clientY);

      const interactive = e.target?.closest?.(
        'a, button, [role="button"], [data-cursor="pointer"]'
      );
      if (interactive) {
        gsap.to(ring, {
          scale: 1.55,
          opacity: 0.9,
          duration: 0.2,
          overwrite: 'auto',
        });
      } else {
        gsap.to(ring, {
          scale: 1,
          opacity: 0.55,
          duration: 0.2,
          overwrite: 'auto',
        });
      }
    };

    const handleLeave = () => {
      revealed = false;
      gsap.to([ring, dot], { opacity: 0, duration: 0.2 });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 hidden overflow-hidden lg:block"
    >
      <div
        ref={ringRef}
        className="fixed top-0 left-0 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-secondary opacity-0 transition-colors"
      />
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary opacity-0"
      />
    </div>
  );
}
