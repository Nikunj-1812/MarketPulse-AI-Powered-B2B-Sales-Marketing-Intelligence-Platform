import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';
import { TextReveal } from '../motion/TextReveal';
import { WORKFLOW_STEPS } from '../landingData';

ensureGsapRegistered();

/**
 * Vertical editorial spine workflow with GSAP ScrollTrigger scrubbed progress bar.
 */
export function HowItWorksSection() {
  const sectionRef = useRef(null);
  const progressLineRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const steps = sectionRef.current?.querySelectorAll('[data-workflow-row]');

      if (progressLineRef.current && sectionRef.current) {
        gsap.fromTo(
          progressLineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current.querySelector('[data-spine-container]'),
              start: 'top 72%',
              end: 'bottom 75%',
              scrub: true,
            },
          }
        );
      }

      if (steps?.length) {
        gsap.from(steps, {
          y: 22,
          opacity: 0,
          duration: 0.48,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="workflow"
      className="border-b border-border bg-app-bg py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Sticky Editorial Header */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              [03 / Revenue Workflow]
            </p>
            <TextReveal
              as="h2"
              mode="words"
              className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]"
            >
              From first page visit to converted customer account.
            </TextReveal>
            <p className="mt-5 max-w-md text-base leading-relaxed text-secondary">
              Every interaction on your companion ERP website feeds deterministically
              into company timelines, buying-intent calculation, team notifications,
              and follow-up execution.
            </p>
          </div>

          {/* Scrubbed Vertical Timeline Rail */}
          <div data-spine-container className="relative pl-7 sm:pl-10 lg:col-span-7">
            {/* Static Spine Track */}
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-2.5 sm:left-3.5 w-px bg-border"
            />
            {/* Scrubbed Primary Progress Spine */}
            <div
              ref={progressLineRef}
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-2.5 sm:left-3.5 w-px origin-top bg-primary"
            />

            <div className="divide-y divide-border border-t border-b border-border">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  data-workflow-row
                  className="group relative py-6 first:pt-5 last:pb-5"
                >
                  {/* Node marker on spine */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[22px] sm:-left-[30px] top-7 h-2.5 w-2.5 rounded-full border-2 border-app-bg bg-secondary/50 transition-colors group-hover:bg-primary"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-secondary">
                        {item.step}
                      </span>
                      <h3 className="text-lg font-semibold text-navy">
                        {item.title}
                      </h3>
                    </div>
                    <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-secondary">
                      {item.tag}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-secondary">
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
