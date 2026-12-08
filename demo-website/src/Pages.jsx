import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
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
  const { selectedKey, trackEvent } = useDemoTracker();

  useEffect(() => {
    if (!selectedKey) return;
    trackEvent({ eventType, page, label });
  }, [selectedKey, eventType, page, label, trackEvent]);
}

export function HomePage() {
  usePageVisitSignal('HOMEPAGE_VISIT', '/', 'Homepage Visit (+5)');
  const { selectedKey, applyCompanyUpdate } = useDemoTracker();

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <h1 className="text-4xl font-bold tracking-tight text-obsidian sm:text-5xl">
              Precision metal accounting from casting floor to bridal showroom.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-graphite">
              AurumERP unifies fine-gold purity ledgers, karigar job-work wastage,
              diamond parcel certificates, and BIS HUID retail billing in one
              auditable system built for Indian jewellery enterprises.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/pricing"
                className="rounded-lg bg-obsidian px-5 py-3 text-sm font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover"
              >
                Explore Transparent Pricing
              </Link>
              <button
                type="button"
                onClick={() =>
                  triggerBrochureDownload(selectedKey, (data, lbl) =>
                    applyCompanyUpdate(data?.company, lbl)
                  )
                }
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-line bg-card px-5 py-3 text-sm font-semibold text-obsidian transition hover:bg-elevated"
              >
                <Download className="h-4 w-4 text-graphite" />
                Download ERP Brochure
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-line bg-card p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between border-b border-stone-line pb-3 text-xs">
              <span className="font-semibold text-obsidian">
                Live Fine-Metal Vault Ledger (Sample UI)
              </span>
              <span className="rounded bg-gold-soft px-2 py-0.5 font-medium text-gold-accent">
                22K · 916 HUID Ready
              </span>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between rounded-lg bg-paper p-3">
                <dt className="text-graphite">Karigar Work-in-Progress</dt>
                <dd className="font-semibold text-obsidian">14,280.45 g Fine Au</dd>
              </div>
              <div className="flex justify-between rounded-lg bg-paper p-3">
                <dt className="text-graphite">Certified Solitaire Parcels</dt>
                <dd className="font-semibold text-obsidian">1,420 Stones (GIA / IGI)</dd>
              </div>
              <div className="flex justify-between rounded-lg bg-paper p-3">
                <dt className="text-graphite">Wastage Variance Tolerance</dt>
                <dd className="font-semibold text-emerald-700">Within ±0.04%</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="border-t border-stone-line bg-card py-14">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-3 sm:px-6">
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
              className="rounded-xl border border-stone-line bg-paper p-6"
            >
              <item.Icon className="h-6 w-6 text-gold-accent" />
              <h2 className="mt-3 text-base font-semibold text-obsidian">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm text-graphite">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ProductPage() {
  usePageVisitSignal('PRODUCT_PAGE_VISIT', '/product', 'Product Page Visit (+10)');
  const { selectedKey, applyCompanyUpdate } = useDemoTracker();

  const modules = [
    {
      Icon: Scale,
      title: 'Karat & Fine-Metal Purity Accounting',
      desc: 'Maintain dual-unit ledgers (gross weight, net weight, touch/purity, and fine 999 equivalent) across 14K, 18K, 22K, platinum, and silver.',
    },
    {
      Icon: Factory,
      title: 'Karigar Job-Work & Dust Recovery',
      desc: 'Issue alloyed gold and stone packets to internal benches or external artisans with stage-level loss thresholds and melting assay reconciliation.',
    },
    {
      Icon: ShieldCheck,
      title: 'BIS Hallmarking & HUID Batch Compliance',
      desc: 'Track hallmarking center outward/inward challans, bind 6-digit HUID codes to SKU tags, and print compliant retail tax invoices.',
    },
    {
      Icon: Award,
      title: 'RFID Showroom POS & Custom Bridal Orders',
      desc: 'Audit 5,000+ ornament tags in minutes, capture custom bridal sizing orders with advance rate booking, and sync branch stock live.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-6">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold text-obsidian">
          Purpose-Built Modules for Every Gram &amp; Carat
        </h1>
        <p className="text-sm leading-relaxed text-graphite">
          Generic accounting tools force jewellery teams into error-prone
          spreadsheets. AurumERP models real bullion, stone, and showroom
          workflows natively.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {modules.map((m) => (
          <div
            key={m.title}
            className="rounded-xl border border-stone-line bg-card p-6"
          >
            <m.Icon className="h-6 w-6 text-gold-accent" />
            <h2 className="mt-3 text-lg font-semibold text-obsidian">
              {m.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-graphite">{m.desc}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-line bg-gold-soft p-6">
        <div>
          <h3 className="text-base font-semibold text-obsidian">
            Need the full technical architecture &amp; hardware compatibility sheet?
          </h3>
          <p className="text-xs text-graphite">
            Includes barcode/RFID printer specs, weighing-scale serial integration, and security architecture.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            triggerBrochureDownload(selectedKey, (data, lbl) =>
              applyCompanyUpdate(data?.company, lbl)
            )
          }
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-obsidian px-4 py-2.5 text-xs font-semibold text-obsidian-contrast hover:bg-obsidian-hover"
        >
          <Download className="h-4 w-4 text-obsidian-contrast" />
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

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-6">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-bold text-obsidian">
          Transparent Annual Licensing for Jewellery Teams
        </h1>
        <p className="text-sm text-graphite">
          Predictable subscription tiers with dedicated bullion-accounting onboarding.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`flex flex-col justify-between rounded-2xl border p-6 ${
              p.featured
                ? 'border-gold-accent bg-card shadow-md'
                : 'border-stone-line bg-card'
            }`}
          >
            <div>
              <h2 className="text-lg font-bold text-obsidian">{p.name}</h2>
              <p className="mt-1 text-xs text-graphite">{p.fit}</p>
              <p className="mt-5 text-3xl font-bold text-obsidian">{p.price}</p>
              <p className="text-xs text-graphite">{p.cadence}</p>

              <ul className="mt-6 space-y-2.5 border-t border-stone-line pt-4 text-xs text-obsidian">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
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
                  : 'border border-stone-line bg-elevated text-obsidian hover:bg-card'
              }`}
            >
              Request {p.name} Proposal
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold text-obsidian">
        Built Alongside Master Jewellers &amp; Bullion Controllers
      </h1>
      <p className="text-base leading-relaxed text-graphite">
        AurumERP is the demonstration B2B software business powering the
        MarketPulse Account-Based Marketing &amp; Sales Intelligence platform.
        It represents a specialized ERP vendor serving jewellery manufacturers in
        Mumbai and Surat, kundan ateliers in Jaipur, and multi-branch retail
        houses across India.
      </p>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-line bg-card p-6">
          <h2 className="text-base font-semibold text-obsidian">
            Why Specialized Jewellery ERP Matters
          </h2>
          <p className="mt-2 text-sm text-graphite">
            Every transaction in fine jewellery involves metal touch conversion,
            stone weight deduction, making-charge formulas, and regulatory
            hallmarking identifiers that standard retail POS systems cannot track.
          </p>
        </div>

        <div className="rounded-xl border border-stone-line bg-card p-6">
          <h2 className="text-base font-semibold text-obsidian">
            Educational ABM Integration Notice
          </h2>
          <p className="mt-2 text-sm text-graphite">
            Page visits, brochure downloads, and enquiry submissions on this site
            send transparent demonstration events to MarketPulse using the
            selected demo company identity in the top banner—never covert IP
            enrichment.
          </p>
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
    if (!form.contactName.trim() || !form.contactEmail.trim()) {
      setErrorMsg('Please enter your name and work email address.');
      return;
    }

    setSubmitting(true);
    const res = await trackEvent({
      eventType: 'CONTACT_FORM_SUBMISSION',
      page: '/contact',
      label: 'Contact Form Submission (+30)',
      metadata: {
        ...form,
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
      <div className="rounded-2xl border border-stone-line bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-obsidian">
          Book a Tailored Jewellery ERP Demonstration
        </h1>
        <p className="mt-1 text-sm text-graphite">
          Submitting this enquiry records a <strong>+30 buying-intent signal</strong>{' '}
          and creates a new sales lead in MarketPulse
          {selectedCompany ? ` for ${selectedCompany.name}` : ''}.
        </p>

        {submittedResult ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <span>Enquiry received by AurumERP Sales Engineering!</span>
            </div>
            {submittedResult.tracked ? (
              <p className="mt-2 text-xs">
                MarketPulse updated{' '}
                <strong>{selectedCompany?.name}</strong> to{' '}
                <strong>
                  {submittedResult.score}/100 ({submittedResult.level} Intent)
                </strong>
                {submittedResult.createdLeadId
                  ? ' and created a new Website Enquiry lead in the CRM pipeline.'
                  : '.'}
              </p>
            ) : (
              <p className="mt-2 text-xs">
                Your form was accepted locally (MarketPulse backend was offline, so tracking degraded gracefully).
              </p>
            )}
            <button
              type="button"
              onClick={() => setSubmittedResult(null)}
              className="mt-4 cursor-pointer rounded-lg bg-obsidian px-3.5 py-2 text-xs font-semibold text-obsidian-contrast hover:bg-obsidian-hover"
            >
              Submit Another Demo Enquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800"
              >
                {errorMsg}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="block text-xs font-medium text-graphite">
                  Your Name *
                </label>
                <input
                  id="c-name"
                  required
                  value={form.contactName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactName: e.target.value }))
                  }
                  placeholder="Vikram Rathore"
                  className="mt-1 h-9 w-full rounded-lg border border-stone-line px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="c-email" className="block text-xs font-medium text-graphite">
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
                  className="mt-1 h-9 w-full rounded-lg border border-stone-line px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-role" className="block text-xs font-medium text-graphite">
                  Designation
                </label>
                <input
                  id="c-role"
                  value={form.designation}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, designation: e.target.value }))
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-stone-line px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="c-plan" className="block text-xs font-medium text-graphite">
                  Interested Tier
                </label>
                <select
                  id="c-plan"
                  value={form.interestedPlan}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, interestedPlan: e.target.value }))
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-stone-line bg-card px-3 text-sm text-obsidian"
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
              <label htmlFor="c-subject" className="block text-xs font-medium text-graphite">
                Enquiry Subject
              </label>
              <input
                id="c-subject"
                value={form.subject}
                onChange={(e) =>
                  setForm((p) => ({ ...p, subject: e.target.value }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-stone-line px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="c-msg" className="block text-xs font-medium text-graphite">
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
                className="mt-1 w-full rounded-lg border border-stone-line p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-lg bg-obsidian py-2.5 text-sm font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover disabled:opacity-60"
            >
              {submitting ? 'Submitting Enquiry...' : 'Request ERP Walkthrough'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
