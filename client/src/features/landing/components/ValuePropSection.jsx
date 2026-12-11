import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';
import { TextReveal } from '../motion/TextReveal';
import { INTENT_SCORING_RULES } from '../landingData';

ensureGsapRegistered();

const SCORE_MAX = 30;

export function ValuePropSection() {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const rows = sectionRef.current?.querySelectorAll('[data-score-row]');
      if (!rows?.length) return;

      gsap.from(rows, {
        x: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 86%',
          once: true,
        },
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="value"
      className="border-b border-border bg-app-bg py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:items-start">
          {/* Editorial Left Column */}
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              [01 / Signal Logic]
            </p>
            <TextReveal
              as="h2"
              mode="words"
              className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]"
            >
              Better signals. Smarter decisions. Stronger pipelines.
            </TextReveal>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-secondary">
              Traditional lead spreadsheets treat every company identically. MarketPulse
              tracks how target B2B accounts evaluate your product — inspecting product
              details, pricing tiers, brochures, and enquiry forms — and turns verified
              engagement into transparent account priority.
            </p>

            {/* Intent Band Legend */}
            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-border pt-6">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-muted">
                  <span className="h-2 w-2 rounded-full bg-[#737373]" />
                  0–39 pts
                </span>
                <p className="mt-1.5 text-sm font-semibold text-navy">Low Intent</p>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-muted">
                  <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                  40–69 pts
                </span>
                <p className="mt-1.5 text-sm font-semibold text-navy">Medium Intent</p>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-muted">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                  70–100 pts
                </span>
                <p className="mt-1.5 text-sm font-semibold text-navy">High Intent</p>
              </div>
            </div>
          </div>

          {/* Right Editorial Scoring Matrix (Hairline Rows + Proportional Weight Bar) */}
          <div className="lg:col-span-6">
            <div className="border-t border-b border-border py-2">
              <div className="flex items-center justify-between border-b border-border pb-3.5 pt-2">
                <div>
                  <h3 className="text-sm font-semibold text-navy">
                    Explainable Buying-Intent Scoring Model
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Backend-calculated, idempotent event weights (capped at 100)
                  </p>
                </div>
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  Server Formula
                </span>
              </div>

              <div className="divide-y divide-border">
                {INTENT_SCORING_RULES.map((rule) => {
                  const numericWeight = Number(rule.points.replace('+', '')) || 10;
                  const pct = Math.round((numericWeight / SCORE_MAX) * 100);
                  return (
                    <div
                      key={rule.activity}
                      data-score-row
                      className="group py-3.5 transition-colors"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-secondary transition-transform group-hover:scale-150 group-hover:bg-primary" />
                          <span className="font-medium text-ink">{rule.activity}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="hidden sm:inline text-xs text-ink-muted">
                            {rule.category}
                          </span>
                          <span className="font-mono text-xs font-semibold text-navy tabular-nums w-10 text-right">
                            {rule.points}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-secondary/45 transition-all duration-300 group-hover:bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
