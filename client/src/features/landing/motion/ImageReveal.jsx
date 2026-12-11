import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, prefersReducedMotion } from './gsapConfig';
import { cn } from '@/lib/cn';

/**
 * Editorial clip-path + gentle inner scale reveal triggered on scroll.
 */
export function ImageReveal({
  children,
  className = '',
  delay = 0,
}) {
  const frameRef = useRef(null);
  const innerRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const gsap = ensureGsapRegistered();
      const frame = frameRef.current;
      const inner = innerRef.current;
      if (!frame || !inner) return;

      gsap.fromTo(
        frame,
        { clipPath: 'inset(10% 0% 10% 0% round 16px)', opacity: 0, y: 24 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          opacity: 1,
          y: 0,
          duration: 0.9,
          delay,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: frame,
            start: 'top 84%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        inner,
        { scale: 1.04 },
        {
          scale: 1,
          duration: 1.1,
          delay,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: frame,
            start: 'top 84%',
            once: true,
          },
        }
      );
    },
    { scope: frameRef }
  );

  return (
    <div ref={frameRef} className={cn('overflow-hidden', className)}>
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}
