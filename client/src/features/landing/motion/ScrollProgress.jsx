import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered } from './gsapConfig';

/**
 * Top hairline scroll progress bar scrubbed cleanly via GSAP ScrollTrigger.
 */
export function ScrollProgress() {
  const barRef = useRef(null);

  useGSAP(() => {
    const gsap = ensureGsapRegistered();
    if (!barRef.current) return;

    gsap.to(barRef.current, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
      },
    });
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left scale-x-0 bg-primary"
      />
    </div>
  );
}
