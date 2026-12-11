import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, prefersReducedMotion } from './gsapConfig';
import { BrandLogo } from '@/components/ui/BrandLogo';

const SESSION_KEY = 'mp_preloader_seen';

function shouldSkipPreloader() {
  if (prefersReducedMotion()) return true;
  if (typeof window === 'undefined') return true;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Brief non-blocking initial editorial reveal curtain.
 * Runs at most once per browser session and skips immediately under reduced motion.
 */
export function Preloader() {
  const [done, setDone] = useState(shouldSkipPreloader);
  const overlayRef = useRef(null);
  const wordRef = useRef(null);

  useGSAP(
    () => {
      if (done || !overlayRef.current) return;
      const gsap = ensureGsapRegistered();

      const markSeen = () => {
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Ignore storage failures in restricted contexts
        }
        setDone(true);
      };

      const tl = gsap.timeline({ onComplete: markSeen });

      tl.fromTo(
        wordRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }
      ).to(overlayRef.current, {
        yPercent: -100,
        duration: 0.42,
        delay: 0.08,
        ease: 'power4.inOut',
      });
    },
    { scope: overlayRef, dependencies: [done] }
  );

  if (done) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101010] text-[#F5F5F5]"
    >
      <div ref={wordRef} className="flex items-center gap-3">
        <BrandLogo size="md" />
        <div>
          <span className="block text-base font-bold tracking-tight">
            MarketPulse
          </span>
          <span className="block text-[11px] tracking-widest text-[#A3A3A3] uppercase">
            Build · Analyze · Prioritize · Convert
          </span>
        </div>
      </div>
    </div>
  );
}
