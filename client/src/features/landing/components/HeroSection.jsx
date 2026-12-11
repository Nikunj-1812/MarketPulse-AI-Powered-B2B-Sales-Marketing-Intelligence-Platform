import { useRef } from 'react';
import { ArrowDown, ArrowRight, Play } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';
import { TextReveal } from '../motion/TextReveal';
import { MagneticButton } from '../motion/MagneticButton';

ensureGsapRegistered();

const HERO_PILLARS = [
  'Account Intelligence',
  'Intent Scoring (0–100)',
  'Storefront Telemetry',
  'RBAC Workspaces',
];

/**
 * Revelk-inspired editorial typographic hero section.
 * Relies on monumental display typography, asymmetric spatial rhythm, crisp hairlines,
 * GSAP staggered entrances + gentle scroll parallax, and MarketPulse's monochrome palette.
 */
export function HeroSection() {
  const sectionRef = useRef(null);
  const headlineWrapRef = useRef(null);
  const { isAuthenticated } = useAuth();

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const el = sectionRef.current;
      if (!el) return;

      gsap.from(el.querySelectorAll('[data-hero-rule]'), {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
      });

      gsap.from(el.querySelectorAll('[data-hero-fade]'), {
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.07,
        delay: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (headlineWrapRef.current) {
        gsap.to(headlineWrapRef.current, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative overflow-hidden border-b border-border bg-app-bg pt-28 pb-16 sm:pt-36 sm:pb-24"
    >
      {/* Subtle monochrome dot texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.28] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Editorial Metadata Rail */}
        <div
          data-hero-fade
          className="flex flex-wrap items-center justify-between gap-3 pb-6"
        >
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">
            MarketPulse · B2B Revenue Intelligence
          </span>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
            Build · Analyze · Prioritize · Convert
          </span>
        </div>

        <div
          data-hero-rule
          aria-hidden="true"
          className="h-px w-full bg-border"
        />

        {/* Monumental Revelk-Style Display Typography */}
        <div ref={headlineWrapRef} className="pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
          <h1 className="text-[2.65rem] leading-[0.98] font-bold tracking-[-0.04em] text-navy sm:text-[4.15rem] lg:text-[5.25rem] xl:text-[6rem]">
            <TextReveal as="span" immediate mode="words" className="block">
              TURN BUYING SIGNALS
            </TextReveal>{' '}
            <span className="mt-1 flex flex-wrap items-baseline gap-x-4 sm:gap-x-6 lg:pl-14 xl:pl-20">
              <TextReveal
                as="span"
                immediate
                delay={0.1}
                mode="words"
                className="font-normal italic text-secondary"
              >
                INTO
              </TextReveal>{' '}
              <TextReveal
                as="span"
                immediate
                delay={0.16}
                mode="words"
                className="text-navy"
              >
                BUSINESS GROWTH.
              </TextReveal>
            </span>
          </h1>
        </div>

        <div
          data-hero-rule
          aria-hidden="true"
          className="h-px w-full bg-border"
        />

        {/* Asymmetric Editorial Lower Composition */}
        <div className="grid grid-cols-1 gap-10 pt-8 sm:pt-10 lg:grid-cols-12 lg:items-end">
          {/* Left Secondary Context & Capability Tags */}
          <div data-hero-fade className="lg:col-span-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              [00 / Account-Based GTM]
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {HERO_PILLARS.map((pillar) => (
                <span
                  key={pillar}
                  className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-secondary"
                >
                  {pillar}
                </span>
              ))}
            </div>
          </div>

          {/* Right Narrative Statement & Magnetic CTAs */}
          <div className="lg:col-span-7 lg:pl-6">
            <p
              data-hero-fade
              className="max-w-xl text-base leading-relaxed text-secondary sm:text-lg"
            >
              Identify the accounts that matter, read buying intent directly from live
              website engagement, and help your sales and marketing teams focus on
              opportunities most likely to convert.
            </p>

            <div
              data-hero-fade
              className="mt-8 flex flex-wrap items-center justify-between gap-6"
            >
              <div className="flex flex-wrap items-center gap-3.5">
                <MagneticButton
                  to={isAuthenticated ? '/dashboard' : '/register'}
                  variant="primary"
                  size="lg"
                >
                  {isAuthenticated ? 'Open Workspace' : 'Explore MarketPulse'}
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>

                <MagneticButton href="#workflow" variant="secondary" size="lg">
                  <Play className="h-3.5 w-3.5 fill-current" />
                  See How It Works
                </MagneticButton>
              </div>

              <a
                href="#value"
                className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted hover:text-navy transition-colors"
              >
                <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                <span>Scroll</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
