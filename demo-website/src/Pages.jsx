import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Download,
  Factory,
  Layers,
  Scale,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useDemoTracker } from './DemoTrackingContext';
import { triggerBrochureDownload } from './tracker';

function usePageVisitSignal(eventType, page, label) {
  const { selectedKey, sessionId, trackEvent } = useDemoTracker();

  useEffect(() => {
    if (!selectedKey) return;
    trackEvent({ eventType, page, label });
  }, [selectedKey, sessionId, eventType, page, label, trackEvent]);
}

const INPUT_CLASS =
  'mt-1.5 h-10 w-full rounded-lg border border-stone-line bg-paper px-3 text-sm text-obsidian placeholder:text-muted-text transition-colors focus-visible:border-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite/30';

export function HomePage() {
  usePageVisitSignal('HOMEPAGE_VISIT', '/', 'Homepage Visit (+5)');
  const { selectedKey, applyCompanyUpdate } = useDemoTracker();
  const [brochureState, setBrochureState] = useState('idle');

  const handleDownload = async () => {
    setBrochureState('loading');
    const res = await triggerBrochureDownload(selectedKey, (data, lbl) =>
      applyCompanyUpdate(data?.company, lbl)
    );
    setBrochureState(res?.ok ? 'done' : 'idle');
    window.setTimeout(() => setBrochureState('idle'), 2400);
  };

  return (
    <div>
      {/* Editorial Commercial SaaS Hero */}
      <section className="border-b border-stone-line bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-graphite">
                AurumERP · Jewellery Manufacturing &amp; Retail Cloud
              </p>
              <h1 className="text-4xl font-bold tracking-[-0.03em] text-obsidian sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                Precision metal accounting from casting floor to bridal showroom.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-graphite sm:text-lg">
                Unify fine-gold purity ledgers, karigar job-work wastage, GIA/IGI
                diamond parcel certificates, and BIS HUID retail billing in one
                auditable enterprise ERP.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/pricing"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-obsidian px-5 text-sm font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover"
                >
                  <span>Explore Licensing Plans</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={brochureState === 'loading'}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-stone-line bg-card px-5 text-sm font-semibold text-obsidian transition hover:bg-elevated disabled:opacity-60"
                >
                  {brochureState === 'done' ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Brochure Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 text-graphite" />
                      <span>Download ERP Brochure</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Clean Monochrome Live Ledger Preview Card */}
            <div className="rounded-2xl border border-stone-line bg-card p-6 shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between border-b border-stone-line pb-3.5 text-xs">
                <span className="font-semibold text-obsidian">
                  Fine-Metal Vault Ledger (Sample UI)
                </span>
                <span className="rounded-md bg-elevated px-2.5 py-0.5 font-mono text-[11px] font-semibold text-graphite">
                  22K · 916 HUID
                </span>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-lg border border-stone-line bg-paper px-3.5 py-3">
                  <dt className="text-graphite">Karigar Work-in-Progress</dt>
                  <dd className="font-mono font-semibold text-obsidian">14,280.45 g Au</dd>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-stone-line bg-paper px-3.5 py-3">
                  <dt className="text-graphite">Certified Solitaire Parcels</dt>
                  <dd className="font-mono font-semibold text-obsidian">1,420 Stones</dd>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-stone-line bg-paper px-3.5 py-3">
                  <dt className="text-graphite">Wastage Variance Tolerance</dt>
                  <dd className="font-mono font-semibold text-obsidian">Within ±0.04%</dd>
                </div>
              </dl>
              <div className="mt-4 border-t border-stone-line pt-3 text-[11px] text-muted-text">
                Illustrative ledger preview · Real-time purity conversion &amp; HUID batching
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industry Use Cases */}
      <section className="border-b border-stone-line bg-card py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-graphite">
              Built for the Jewellery Value Chain
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
              One ERP platform across factories, vaults, and flagship showrooms.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              {
                Icon: Factory,
                title: 'Jewellery Manufacturers',
                body: 'Track CAD-to-casting trees, wax setting, filing dust recovery, and karigar metal balances gram-for-gram.',
              },
              {
                Icon: Layers,
                title: 'Bullion & Diamond Wholesalers',
                body: 'Manage approval memos, travelling trunk stock, carat-sieve parcel splits, and purity-converted B2B ledgers.',
              },
              {
                Icon: Store,
                title: 'Multi-Showroom Retailers',
                body: 'Automate daily gold rate boards, RFID tray stocktakes, old-gold exchange valuation, and GST HUID billing.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-stone-line bg-paper p-6 transition-colors hover:border-graphite/50"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-line bg-card text-obsidian">
                  <item.Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-obsidian">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-graphite">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Operational Workflow */}
      <section className="border-b border-stone-line bg-paper py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-graphite">
                End-to-End Traceability
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
                Every gram accounted for at every handoff.
              </h2>
            </div>
            <Link
              to="/product"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-obsidian hover:underline"
            >
              <span>Inspect All Product Modules</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Bullion Receipt', desc: 'Log 999 fine metal purchases, assay purity, and vault location.' },
              { step: '02', title: 'Karigar Issue', desc: 'Issue gold & stone packets with strict wastage tolerances.' },
              { step: '03', title: 'HUID Tagging', desc: 'Bind 6-digit BIS hallmarking IDs and RFID ornament barcodes.' },
              { step: '04', title: 'Showroom Billing', desc: 'Live rate-board POS invoicing, old-gold exchange, and GST returns.' },
            ].map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-stone-line bg-card p-5"
              >
                <span className="font-mono text-xs font-bold text-graphite">
                  {stage.step}
                </span>
                <h3 className="mt-2.5 text-base font-semibold text-obsidian">
                  {stage.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-graphite">
                  {stage.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-card py-16 sm:py-20">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
            Ready to modernize your bullion &amp; showroom operations?
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-graphite sm:text-base">
            Schedule a guided walkthrough tailored to your manufacturing plant,
            wholesale office, or multi-city showroom chain.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <Link
              to="/contact"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-obsidian px-6 text-sm font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover"
            >
              <span>Book ERP Walkthrough</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-11 items-center rounded-lg border border-stone-line bg-paper px-6 text-sm font-semibold text-obsidian transition hover:bg-elevated"
            >
              Compare Licensing Tiers
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ProductPage() {
  usePageVisitSignal('PRODUCT_PAGE_VISIT', '/product', 'Product Page Visit (+10)');
  const { selectedKey, applyCompanyUpdate } = useDemoTracker();
  const [activeIdx, setActiveIdx] = useState(0);

  const modules = [
    {
      Icon: Scale,
      tag: '01 / Metal Ledger',
      title: 'Karat & Fine-Metal Purity Accounting',
      desc: 'Maintain dual-unit ledgers (gross weight, net weight, touch/purity, and fine 999 equivalent) across 14K, 18K, 22K, platinum, and silver.',
      bullets: [
        'Automated 999 fine-gold conversion on every voucher',
        'Multi-vault & branch stock reconciliation',
        'Diamond parcel tracking by carat, clarity, cut & GIA/IGI cert',
      ],
    },
    {
      Icon: Factory,
      tag: '02 / Manufacturing',
      title: 'Karigar Job-Work & Dust Recovery',
      desc: 'Issue alloyed gold and stone packets to internal benches or external artisans with stage-level loss thresholds and melting assay reconciliation.',
      bullets: [
        'CAD-to-casting tree batch tracking',
        'Stage-wise wastage limits & variance alerts',
        'Automated karigar metal balance statements',
      ],
    },
    {
      Icon: ShieldCheck,
      tag: '03 / Compliance',
      title: 'BIS Hallmarking & HUID Batch Compliance',
      desc: 'Track hallmarking center outward/inward challans, bind 6-digit HUID codes to SKU tags, and print compliant retail tax invoices.',
      bullets: [
        'Hallmarking center outward/inward challan tracking',
        '6-digit HUID binding per SKU barcode',
        'GST & e-Invoice compliant retail/B2B billing',
      ],
    },
    {
      Icon: Award,
      tag: '04 / Retail POS',
      title: 'RFID Showroom POS & Custom Bridal Orders',
      desc: 'Audit 5,000+ ornament tags in minutes, capture custom bridal sizing orders with advance rate booking, and sync branch stock live.',
      bullets: [
        'Rapid RFID tray stocktake with variance reports',
        'Old-gold exchange valuation & purity testing logs',
        'Live daily gold/silver rate boards across branches',
      ],
    },
  ];

  const activeMod = modules[activeIdx] || modules[0];

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-graphite">
          Product Capabilities
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-obsidian sm:text-4xl">
          Purpose-Built Modules for Every Gram &amp; Carat
        </h1>
        <p className="text-base leading-relaxed text-graphite">
          Generic accounting software forces jewellery teams into fragile
          spreadsheets. AurumERP models real bullion, stone, karigar, and showroom
          workflows natively.
        </p>
      </div>

      {/* Interactive Module Spotlight */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="divide-y divide-stone-line border-t border-b border-stone-line lg:col-span-5">
          {modules.map((m, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={m.title}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-4 text-left transition-colors ${
                  selected ? 'bg-elevated' : 'hover:bg-card'
                }`}
              >
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase text-graphite">
                    {m.tag}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-obsidian">
                    {m.title}
                  </p>
                </div>
                <ArrowRight
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    selected ? 'translate-x-0.5 text-obsidian' : 'text-graphite/60'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-stone-line bg-card p-7 lg:col-span-7">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-line bg-paper text-obsidian">
              <activeMod.Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-mono text-xs font-semibold uppercase text-graphite">
                {activeMod.tag}
              </p>
              <h2 className="text-xl font-bold text-obsidian">{activeMod.title}</h2>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-graphite sm:text-base">
            {activeMod.desc}
          </p>

          <ul className="mt-6 space-y-2.5 border-t border-stone-line pt-5">
            {activeMod.bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-obsidian">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-graphite" />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-1.5 rounded-lg bg-obsidian px-4 py-2.5 text-xs font-semibold text-obsidian-contrast hover:bg-obsidian-hover"
            >
              View Plan Availability
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-lg border border-stone-line bg-paper px-4 py-2.5 text-xs font-semibold text-obsidian hover:bg-elevated"
            >
              Request Module Demo
            </Link>
          </div>
        </div>
      </div>

      {/* Brochure Download Banner */}
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-stone-line bg-card p-6 sm:p-8">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-graphite">
            Technical Specification Sheet
          </p>
          <h3 className="mt-1.5 text-lg font-semibold text-obsidian">
            Download the AurumERP Architecture &amp; Hardware Compatibility Brochure
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-graphite sm:text-sm">
            Covers barcode/RFID printer specs, weighing-scale serial integration,
            karigar ledger architecture, and deployment security.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            triggerBrochureDownload(selectedKey, (data, lbl) =>
              applyCompanyUpdate(data?.company, lbl)
            )
          }
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-obsidian px-5 py-3 text-xs font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover"
        >
          <Download className="h-4 w-4" />
          Download Product Brochure
        </button>
      </div>
    </div>
  );
}

export function PricingPage() {
  usePageVisitSignal('PRICING_PAGE_VISIT', '/pricing', 'Pricing Page Visit (+20)');

  const plans = [
    {
      name: 'Wholesale & Atelier',
      price: '₹28,000',
      cadence: 'per month · billed annually',
      fit: 'Single factory or wholesale office up to 15 users',
      features: [
        'Fine-metal & purity accounting ledger',
        'Approval memo & trunk stock tracking',
        'Barcode tag printing & weighing scale sync',
        'GST & e-Invoice compliance',
      ],
    },
    {
      name: 'Multi-Showroom Retail',
      price: '₹65,000',
      cadence: 'per month · billed annually',
      fit: 'Retail chains with 2–10 showrooms & central vault',
      featured: true,
      features: [
        'Live rate-board POS & old-gold exchange',
        'BIS HUID hallmarking lifecycle control',
        'RFID tray stocktake & inter-branch transfers',
        'Custom bridal order & gold-scheme management',
      ],
    },
    {
      name: 'Enterprise Manufacturing',
      price: '₹1,35,000',
      cadence: 'per month · billed annually',
      fit: 'Multi-plant manufacturers & diamond exporters',
      features: [
        'CAD-to-casting tree & karigar wastage engine',
        'GIA / IGI diamond parcel & sieve management',
        'Dedicated sandbox, SSO & custom ERP connectors',
        'On-site data migration & plant onboarding',
      ],
    },
  ];

  const comparisonRows = [
    { feature: 'Fine-Metal Purity Accounting', atelier: 'Included', retail: 'Included', enterprise: 'Included' },
    { feature: 'BIS HUID & GST Compliance', atelier: 'Included', retail: 'Included', enterprise: 'Included' },
    { feature: 'RFID Multi-Showroom Stocktake', atelier: '—', retail: 'Up to 10 branches', enterprise: 'Unlimited branches' },
    { feature: 'Karigar Job-Work & Casting Trees', atelier: 'Basic', retail: 'Standard', enterprise: 'Full Multi-Plant' },
    { feature: 'GIA / IGI Diamond Parcel Sieves', atelier: '—', retail: 'Optional', enterprise: 'Included' },
    { feature: 'Dedicated Onboarding & Data Migration', atelier: 'Remote', retail: 'Guided', enterprise: 'On-Site Dedicated' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-2.5">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-graphite">
          Annual Enterprise Licensing
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-obsidian sm:text-4xl">
          Transparent Licensing for Jewellery Enterprises
        </h1>
        <p className="text-sm leading-relaxed text-graphite sm:text-base">
          Predictable annual tiers scaled by user count, showroom branches, and
          manufacturing complexity. No online card checkout — all engagements begin
          with a tailored ERP architecture proposal.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${
              p.featured
                ? 'border-obsidian bg-card shadow-md'
                : 'border-stone-line bg-card'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-obsidian">{p.name}</h2>
                {p.featured && (
                  <span className="rounded-md bg-obsidian px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-obsidian-contrast">
                    Most Selected
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-graphite">{p.fit}</p>
              <p className="mt-6 font-mono text-3xl font-bold tracking-tight text-obsidian">
                {p.price}
              </p>
              <p className="mt-1 text-xs text-graphite">{p.cadence}</p>

              <ul className="mt-6 space-y-2.5 border-t border-stone-line pt-5 text-xs text-obsidian">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-graphite" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to={`/contact?plan=${encodeURIComponent(p.name)}`}
              className={`mt-8 block rounded-lg py-2.5 text-center text-xs font-semibold transition ${
                p.featured
                  ? 'bg-obsidian text-obsidian-contrast hover:bg-obsidian-hover'
                  : 'border border-stone-line bg-elevated text-obsidian hover:bg-paper'
              }`}
            >
              Request {p.name} Proposal
            </Link>
          </div>
        ))}
      </div>

      {/* Plan Comparison Matrix */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-obsidian">Capability Comparison</h2>
        <div className="overflow-x-auto rounded-2xl border border-stone-line bg-card">
          <table className="min-w-full divide-y divide-stone-line text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-elevated/70 font-mono text-[11px] uppercase tracking-wider text-graphite">
                <th className="px-4 py-3.5">Capability</th>
                <th className="px-4 py-3.5">Wholesale &amp; Atelier</th>
                <th className="px-4 py-3.5">Multi-Showroom Retail</th>
                <th className="px-4 py-3.5">Enterprise Manufacturing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-line">
              {comparisonRows.map((row) => (
                <tr key={row.feature} className="hover:bg-paper/60">
                  <td className="px-4 py-3.5 font-medium text-obsidian">{row.feature}</td>
                  <td className="px-4 py-3.5 text-graphite">{row.atelier}</td>
                  <td className="px-4 py-3.5 font-medium text-obsidian">{row.retail}</td>
                  <td className="px-4 py-3.5 text-graphite">{row.enterprise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-text">
          Note: Pricing tiers shown are illustrative educational B2B ERP licensing estimates. No real payment processing or billing occurs on this demonstration storefront.
        </p>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-graphite">
          About AurumERP
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-obsidian sm:text-4xl">
          Built Alongside Master Jewellers &amp; Bullion Controllers
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-graphite">
          AurumERP is the companion B2B software storefront powering the MarketPulse
          Account-Based Marketing &amp; Sales Intelligence platform. It models a
          specialized ERP provider serving jewellery manufacturers in Mumbai and
          Surat, kundan ateliers in Jaipur, and multi-branch retail chains across
          India.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-line bg-card p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-graphite">
            Mission
          </p>
          <h2 className="mt-2 text-lg font-semibold text-obsidian">
            Eliminate metal-accounting blind spots
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-graphite">
            Every transaction in fine jewellery combines metal touch conversion,
            stone weight deduction, making-charge formulas, and regulatory
            hallmarking IDs that generic POS tools cannot reconcile.
          </p>
        </div>

        <div className="rounded-xl border border-stone-line bg-card p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-graphite">
            Vision
          </p>
          <h2 className="mt-2 text-lg font-semibold text-obsidian">
            Connect storefront engagement to B2B revenue intelligence
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-graphite">
            By pairing AurumERP with MarketPulse, sales and marketing teams see
            which jewellery enterprises are evaluating pricing, downloading technical
            brochures, or requesting walkthroughs in real time.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-line bg-card p-6 sm:p-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-graphite">
          Transparent Educational ABM Integration
        </p>
        <h2 className="mt-2 text-lg font-semibold text-obsidian">
          How visitor tracking works on this storefront
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-graphite">
          Page visits, brochure downloads, simulated return sessions, and contact
          enquiries emit validated REST events to MarketPulse using the explicitly
          selected demonstration company identity in the top bar. No covert IP
          enrichment or unauthorized personal tracking is performed.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/product"
            className="rounded-lg bg-obsidian px-4 py-2.5 text-xs font-semibold text-obsidian-contrast hover:bg-obsidian-hover"
          >
            Explore ERP Modules
          </Link>
          <Link
            to="/contact"
            className="rounded-lg border border-stone-line bg-paper px-4 py-2.5 text-xs font-semibold text-obsidian hover:bg-elevated"
          >
            Contact Sales Engineering
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { selectedCompany, trackEvent } = useDemoTracker();
  const params = new URLSearchParams(window.location.search);
  const initialPlan = params.get('plan') || 'Enterprise Manufacturing';

  const [form, setForm] = useState({
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    designation: 'Director / ERP Lead',
    interestedPlan: initialPlan,
    subject: 'Schedule Live AurumERP Walkthrough',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = form.contactName.trim();
    const trimmedEmail = form.contactEmail.trim();
    const trimmedPhone = form.contactPhone.trim();

    if (!trimmedName || !trimmedEmail) {
      setErrorMsg('Please enter your full name and work email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid work email address.');
      return;
    }
    if (trimmedPhone && !/^[+\d\s()-]{7,20}$/.test(trimmedPhone)) {
      setErrorMsg('Please enter a valid contact phone number (7–20 digits/symbols).');
      return;
    }

    setSubmitting(true);
    const res = await trackEvent({
      eventType: 'CONTACT_FORM_SUBMISSION',
      page: '/contact',
      label: 'Contact Form Submission (+30)',
      metadata: {
        ...form,
        contactName: trimmedName,
        contactEmail: trimmedEmail,
        contactPhone: trimmedPhone,
        createLead: true,
        estimatedValue:
          form.interestedPlan === 'Enterprise Manufacturing'
            ? 1620000
            : form.interestedPlan === 'Multi-Showroom Retail'
              ? 780000
              : 336000,
      },
    });
    setSubmitting(false);

    setSubmittedResult({
      tracked: Boolean(res?.ok),
      score: res?.data?.company?.intentScore,
      level: res?.data?.company?.intentLevel,
      createdLeadId: res?.data?.createdLeadId,
    });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-stone-line bg-card p-6 shadow-xs sm:p-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-graphite">
          Sales Engineering Enquiry
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-obsidian sm:text-3xl">
          Book a Tailored Jewellery ERP Demonstration
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-graphite">
          Submitting this enquiry records a <strong>+30 buying-intent signal</strong>{' '}
          and creates a new Website Enquiry lead in MarketPulse
          {selectedCompany ? ` for ${selectedCompany.name}` : ''}.
        </p>

        {submittedResult ? (
          <div className="mt-6 rounded-xl border border-stone-line bg-elevated p-5 text-sm text-obsidian">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-obsidian" />
              <span>Enquiry received by AurumERP Sales Engineering</span>
            </div>
            {submittedResult.tracked ? (
              <p className="mt-2 text-xs leading-relaxed text-graphite">
                MarketPulse updated{' '}
                <strong className="text-obsidian">{selectedCompany?.name}</strong> to{' '}
                <strong className="font-mono text-obsidian">
                  {submittedResult.score}/100 ({submittedResult.level} Intent)
                </strong>
                {submittedResult.createdLeadId
                  ? ' and created a new Website Enquiry lead in the CRM pipeline.'
                  : '.'}
              </p>
            ) : (
              <p className="mt-2 text-xs text-graphite">
                Your form was accepted locally (MarketPulse backend was offline, so
                tracking degraded gracefully).
              </p>
            )}
            <button
              type="button"
              onClick={() => setSubmittedResult(null)}
              className="mt-4 cursor-pointer rounded-lg bg-obsidian px-4 py-2 text-xs font-semibold text-obsidian-contrast hover:bg-obsidian-hover"
            >
              Submit Another Demo Enquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {errorMsg ? (
              <div
                role="alert"
                className="rounded-lg border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {errorMsg}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="block text-xs font-semibold text-obsidian">
                  Full Name *
                </label>
                <input
                  id="c-name"
                  required
                  value={form.contactName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactName: e.target.value }))
                  }
                  placeholder="Vikram Rathore"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="c-email" className="block text-xs font-semibold text-obsidian">
                  Work Email *
                </label>
                <input
                  id="c-email"
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactEmail: e.target.value }))
                  }
                  placeholder="vikram@jaipurkundan.example.com"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-phone" className="block text-xs font-semibold text-obsidian">
                  Phone Number
                </label>
                <input
                  id="c-phone"
                  type="tel"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactPhone: e.target.value }))
                  }
                  placeholder="+91 98200 11223"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="c-company" className="block text-xs font-semibold text-obsidian">
                  Associated Demo Company
                </label>
                <input
                  id="c-company"
                  readOnly
                  value={
                    selectedCompany
                      ? `${selectedCompany.name} (${selectedCompany.location})`
                      : 'Select demo company in top bar'
                  }
                  className={`${INPUT_CLASS} cursor-not-allowed opacity-75`}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-role" className="block text-xs font-semibold text-obsidian">
                  Designation
                </label>
                <input
                  id="c-role"
                  value={form.designation}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, designation: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="c-plan" className="block text-xs font-semibold text-obsidian">
                  Interested Licensing Tier
                </label>
                <select
                  id="c-plan"
                  value={form.interestedPlan}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, interestedPlan: e.target.value }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="Wholesale & Atelier">Wholesale &amp; Atelier</option>
                  <option value="Multi-Showroom Retail">Multi-Showroom Retail</option>
                  <option value="Enterprise Manufacturing">
                    Enterprise Manufacturing
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="c-subject" className="block text-xs font-semibold text-obsidian">
                Enquiry Subject
              </label>
              <input
                id="c-subject"
                value={form.subject}
                onChange={(e) =>
                  setForm((p) => ({ ...p, subject: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="c-msg" className="block text-xs font-semibold text-obsidian">
                Operational Requirements
              </label>
              <textarea
                id="c-msg"
                rows={3}
                value={form.message}
                onChange={(e) =>
                  setForm((p) => ({ ...p, message: e.target.value }))
                }
                placeholder="Share showroom count, manufacturing plants, or HUID migration timeline..."
                className="mt-1.5 w-full rounded-lg border border-stone-line bg-paper p-3 text-sm text-obsidian placeholder:text-muted-text transition-colors focus-visible:border-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite/30"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-lg bg-obsidian py-3 text-sm font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Submitting Enquiry...' : 'Request ERP Walkthrough'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
