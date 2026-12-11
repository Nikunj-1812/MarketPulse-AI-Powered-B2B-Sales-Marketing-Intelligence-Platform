import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';
import { TextReveal } from '../motion/TextReveal';
import { BUSINESS_BENEFITS } from '../landingData';

ensureGsapRegistered();

export function BenefitsSection({ demoUrl }) {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const rows = sectionRef.current?.querySelectorAll('[data-benefit-row]');
      if (!rows?.length) return;

      gsap.from(rows, {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="benefits"
      className="border-b border-border bg-surface py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
            [06 / Practical Outcomes]
          </p>
          <TextReveal
            as="h2"
            mode="words"
            className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]"
          >
            Clarity for sales. Precision for marketing.
          </TextReveal>
        </div>

        {/* Hairline 2-column editorial typography blocks (zero boxy card repetition) */}
        <div className="mt-14 grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {BUSINESS_BENEFITS.map((item, idx) => (
            <div
              key={item.title}
              data-benefit-row
              className="border-t border-border py-7"
            >
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-xs font-semibold text-secondary">
                  0{idx + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-navy">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-secondary">
                    {item.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Companion Demo Storefront Banner */}
        <div className="mt-10 flex flex-col justify-between gap-6 rounded-2xl border border-border bg-app-bg p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              Live Educational Scenario · AurumERP Storefront
            </p>
            <h3 className="mt-2 text-lg font-semibold text-navy">
              Test real visitor tracking from our demonstration Jewellery ERP website
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-secondary">
              Browse the separate demonstration product, pricing, brochure download, and
              contact pages as a simulated jewellery account to watch buying-intent
              scores update inside MarketPulse.
            </p>
          </div>
          {demoUrl && (
            <a
              href={demoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-navy transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              <span>Launch Demo Storefront</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
