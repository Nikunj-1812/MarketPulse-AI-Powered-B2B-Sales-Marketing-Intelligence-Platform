import { useState, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';
import { TextReveal } from '../motion/TextReveal';
import { PLATFORM_MODULES } from '../landingData';

ensureGsapRegistered();

/**
 * Interactive Nothin-inspired numbered index + sticky live module inspector.
 * Eliminates monotonous card grids in favor of crisp hairline editorial rows.
 */
export function ProductIntroSection() {
  const sectionRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeModule = PLATFORM_MODULES[activeIndex] || PLATFORM_MODULES[0];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const rows = sectionRef.current?.querySelectorAll('[data-index-row]');
      if (!rows?.length) return;

      gsap.from(rows, {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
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
      id="product"
      className="border-b border-border bg-surface py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
            [02 / Platform Architecture]
          </p>
          <TextReveal
            as="h2"
            mode="words"
            className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]"
          >
            Every account has a story. MarketPulse helps you read it.
          </TextReveal>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-secondary">
            Explore the eight integrated MERN modules working together behind every
            B2B customer record, intent calculation, and team assignment.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Interactive Hairline Index Rows */}
          <div className="divide-y divide-border border-t border-b border-border lg:col-span-7">
            {PLATFORM_MODULES.map((mod, idx) => {
              const selected = idx === activeIndex;
              const num = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={mod.id}
                  type="button"
                  data-index-row
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  aria-pressed={selected}
                  className={`group flex w-full items-center justify-between gap-4 py-4 px-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                    selected ? 'bg-surface-muted/80' : 'hover:bg-app-bg/60'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums transition-colors ${
                        selected ? 'text-navy' : 'text-ink-muted'
                      }`}
                    >
                      {num}
                    </span>
                    <span
                      className={`truncate text-base font-semibold transition-transform duration-200 ${
                        selected
                          ? 'translate-x-1 text-navy'
                          : 'text-ink group-hover:translate-x-1 group-hover:text-navy'
                      }`}
                    >
                      {mod.title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      {mod.label.split(' / ')[1]}
                    </span>
                    <ArrowUpRight
                      className={`h-4 w-4 transition-all duration-200 ${
                        selected
                          ? 'text-navy translate-x-0.5 -translate-y-0.5'
                          : 'text-ink-muted opacity-50 group-hover:opacity-100'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sticky Module Inspector */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div
              key={activeModule.id}
              className="rounded-2xl border border-border bg-app-bg p-7 shadow-2xs animate-[dropdownIn_200ms_ease-out]"
            >
              <div className="flex items-center justify-between border-b border-border pb-4">
                <span className="inline-flex items-center rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                  {activeModule.label}
                </span>
                <span className="font-mono text-xs text-ink-muted">
                  {String(activeIndex + 1).padStart(2, '0')} / 08
                </span>
              </div>

              <h3 className="mt-6 text-2xl font-bold tracking-tight text-navy">
                {activeModule.title}
              </h3>

              <p className="mt-4 text-sm leading-relaxed text-secondary sm:text-base">
                {activeModule.description}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Backend Layer
                  </p>
                  <p className="mt-1 text-xs font-semibold text-navy">
                    Express REST & Mongoose
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Access Control
                  </p>
                  <p className="mt-1 text-xs font-semibold text-navy">
                    Role-Scoped Enforcement
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
