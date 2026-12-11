import { useRef } from 'react';
import { Check } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap, prefersReducedMotion } from '../motion/gsapConfig';
import { TextReveal } from '../motion/TextReveal';
import { CORE_FEATURES } from '../landingData';

ensureGsapRegistered();

function AccountIntentVisual() {
  const sampleBars = [
    { name: 'Zaveri Heritage Jewels', score: 90, band: 'High Intent', color: '#22C55E' },
    { name: 'Suvarna Craft Exports', score: 75, band: 'High Intent', color: '#22C55E' },
    { name: 'Kundan Wholesale House', score: 55, band: 'Medium Intent', color: '#F59E0B' },
    { name: 'Mehta Ornaments Pvt Ltd', score: 25, band: 'Low Intent', color: '#737373' },
  ];

  return (
    <div className="rounded-2xl border border-border bg-app-bg p-6">
      <div className="flex items-center justify-between border-b border-border pb-3.5">
        <span className="font-mono text-xs font-semibold text-navy">
          INTENT SCORE DISTRIBUTION
        </span>
        <span className="font-mono text-[11px] text-ink-muted">0–100 CAP</span>
      </div>
      <div className="mt-5 space-y-4">
        {sampleBars.map((row) => (
          <div key={row.name}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink">{row.name}</span>
              <span className="font-mono font-semibold text-navy tabular-nums">
                {row.score} pts · {row.band}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${row.score}%`, backgroundColor: row.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PipelineTelemetryVisual() {
  const stages = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted'];
  const events = [
    { event: 'Contact form submitted', path: '/contact', pts: '+30' },
    { event: 'Pricing tier inspected', path: '/pricing', pts: '+20' },
    { event: 'ERP Brochure downloaded', path: '/product', pts: '+15' },
  ];

  return (
    <div className="rounded-2xl border border-border bg-app-bg p-6">
      <div className="flex items-center justify-between border-b border-border pb-3.5">
        <span className="font-mono text-xs font-semibold text-navy">
          PIPELINE & STOREFRONT STREAM
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-secondary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          LIVE TELEMETRY
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {stages.map((stage, i) => (
          <span
            key={stage}
            className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium ${
              i >= 4
                ? 'border-secondary/50 bg-surface-muted text-navy font-semibold'
                : 'border-border bg-surface text-secondary'
            }`}
          >
            {stage}
          </span>
        ))}
      </div>

      <div className="mt-5 divide-y divide-border border-t border-border">
        {events.map((ev) => (
          <div
            key={ev.event}
            className="flex items-center justify-between py-2.5 text-xs"
          >
            <div>
              <p className="font-medium text-ink">{ev.event}</p>
              <p className="font-mono text-[11px] text-ink-muted">AurumERP {ev.path}</p>
            </div>
            <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono font-semibold text-navy">
              {ev.pts}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CampaignAnalyticsVisual() {
  const criteria = [
    { label: 'Industry', value: 'Jewellery' },
    { label: 'Region', value: 'India' },
    { label: 'Min Intent Score', value: '>= 60 pts' },
    { label: 'Company Size', value: 'Medium · Large' },
  ];

  return (
    <div className="rounded-2xl border border-border bg-app-bg p-6">
      <div className="flex items-center justify-between border-b border-border pb-3.5">
        <span className="font-mono text-xs font-semibold text-navy">
          AUDIENCE SEGMENTATION RULE
        </span>
        <span className="font-mono text-[11px] text-ink-muted">CampaignAccounts</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {criteria.map((c) => (
          <div key={c.label} className="rounded-lg border border-border bg-surface p-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              {c.label}
            </p>
            <p className="mt-1 text-xs font-semibold text-navy">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3 text-xs">
        <span className="text-secondary">Aggregated Output Source</span>
        <span className="font-mono font-semibold text-navy">6 MongoDB Charts</span>
      </div>
    </div>
  );
}

const BANDS = [
  {
    id: 'band-intent',
    primary: CORE_FEATURES[0],
    secondary: CORE_FEATURES[1],
    Visual: AccountIntentVisual,
    reverse: false,
  },
  {
    id: 'band-pipeline',
    primary: CORE_FEATURES[2],
    secondary: CORE_FEATURES[3],
    Visual: PipelineTelemetryVisual,
    reverse: true,
  },
  {
    id: 'band-campaigns',
    primary: CORE_FEATURES[4],
    secondary: CORE_FEATURES[5],
    Visual: CampaignAnalyticsVisual,
    reverse: false,
  },
];

export function FeaturesSection() {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const bands = sectionRef.current?.querySelectorAll('[data-feature-band]');
      if (!bands?.length) return;

      bands.forEach((band) => {
        gsap.from(band, {
          y: 28,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: band,
            start: 'top 86%',
            once: true,
          },
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="features"
      className="border-b border-border bg-surface py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
            [04 / Core Capabilities]
          </p>
          <TextReveal
            as="h2"
            mode="words"
            className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]"
          >
            Purpose-built capabilities across the entire B2B funnel.
          </TextReveal>
        </div>

        <div className="mt-16 divide-y divide-border border-t border-b border-border">
          {BANDS.map(({ id, primary, secondary, Visual, reverse }) => (
            <div
              key={id}
              data-feature-band
              className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:gap-12"
            >
              {/* Copy side pairing two closely linked capabilities */}
              <div className={`space-y-8 lg:col-span-6 ${reverse ? 'lg:order-2' : ''}`}>
                {[primary, secondary].map((feat) => (
                  <div key={feat.id}>
                    <span className="inline-flex items-center rounded-md bg-surface-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                      {feat.eyebrow}
                    </span>
                    <h3 className="mt-2.5 text-xl font-bold tracking-tight text-navy">
                      {feat.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-secondary">
                      {feat.description}
                    </p>
                    <ul className="mt-3.5 flex flex-wrap gap-x-5 gap-y-2">
                      {feat.highlights.map((pt) => (
                        <li
                          key={pt}
                          className="flex items-center gap-1.5 text-xs font-medium text-ink"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0 text-secondary" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Interactive Architectural Schematic Visual */}
              <div className={`lg:col-span-6 ${reverse ? 'lg:order-1' : ''}`}>
                <Visual />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
