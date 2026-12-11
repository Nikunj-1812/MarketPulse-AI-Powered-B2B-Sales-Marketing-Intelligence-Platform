import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';

ensureGsapRegistered();

const SIGNALS = [
  'ACCOUNT INTELLIGENCE',
  'BUYING INTENT SCORING',
  'STOREFRONT TELEMETRY',
  'CAMPAIGN TARGETING',
  'PIPELINE CONVERSION',
  'REAL-TIME SOCKET ALERTS',
];

/**
 * Editorial monochrome horizontal signal marquee between Hero and Value Proposition.
 * Pauses on pointer hover and stays static under prefers-reduced-motion.
 */
export function KineticMarquee() {
  const trackRef = useRef(null);
  const tweenRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !trackRef.current) return;

      tweenRef.current = gsap.to(trackRef.current, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1,
      });
    },
    { scope: trackRef }
  );

  const handlePause = () => {
    tweenRef.current?.pause();
  };

  const handleResume = () => {
    tweenRef.current?.resume();
  };

  const items = [...SIGNALS, ...SIGNALS];

  return (
    <div
      aria-label="MarketPulse capability ticker"
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      className="overflow-hidden border-b border-border bg-surface py-3.5 select-none"
    >
      <div
        ref={trackRef}
        className="flex w-max items-center gap-8 whitespace-nowrap will-change-transform"
      >
        {items.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center gap-8">
            <span className="font-mono text-xs font-semibold tracking-[0.18em] text-secondary">
              {label}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-secondary/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
