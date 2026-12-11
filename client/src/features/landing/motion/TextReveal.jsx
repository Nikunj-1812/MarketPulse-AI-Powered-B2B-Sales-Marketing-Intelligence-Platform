import { useMemo, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, prefersReducedMotion } from './gsapConfig';
import { cn } from '@/lib/cn';

/**
 * Splits text cleanly into React word spans and reveals them via GSAP
 * (either immediately on mount for the Hero, or ScrollTrigger on scroll).
 */
export function TextReveal({
  text,
  children,
  as: Tag = 'h2',
  mode = 'words',
  immediate = false,
  delay = 0,
  stagger = 0.04,
  className = '',
}) {
  const containerRef = useRef(null);
  const rawText = typeof text === 'string' ? text : typeof children === 'string' ? children : '';

  const tokens = useMemo(() => {
    if (!rawText) return [];
    if (mode === 'chars') {
      return rawText.split('');
    }
    return rawText.split(/\s+/).filter(Boolean);
  }, [rawText, mode]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const gsap = ensureGsapRegistered();
      const targets = containerRef.current?.querySelectorAll('[data-reveal-token]');
      if (!targets?.length) return;

      const animConfig = {
        yPercent: 0,
        opacity: 1,
        duration: 0.72,
        ease: 'power3.out',
        stagger,
        delay,
      };

      if (!immediate) {
        animConfig.scrollTrigger = {
          trigger: containerRef.current,
          start: 'top 86%',
          once: true,
        };
      }

      gsap.fromTo(
        targets,
        { yPercent: 110, opacity: 0 },
        animConfig
      );
    },
    { scope: containerRef, dependencies: [rawText, immediate, delay, stagger] }
  );

  return (
    <Tag ref={containerRef} className={cn(className)}>
      {tokens.map((tok, idx) => (
        <span key={`${tok}-${idx}`}>
          <span className="inline-block overflow-hidden align-bottom">
            <span
              data-reveal-token
              className="inline-block will-change-transform"
            >
              {tok === ' ' ? '\u00A0' : tok}
            </span>
          </span>
          {mode === 'words' && idx < tokens.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
