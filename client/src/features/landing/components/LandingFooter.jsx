import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

const LEGAL_COPY = {
  privacy: {
    title: 'Privacy & Educational Data Notice',
    body: [
      'MarketPulse is an educational full-stack B2B Account-Based Marketing (ABM) and Sales Intelligence platform built on the MERN stack.',
      'Demo visitor tracking uses explicit simulated company identities or session identifiers provided on the companion AurumERP demonstration storefront. No commercial anonymous IP enrichment or unauthorized personal tracking is performed.',
      'Authenticated workspace data — including companies, contacts, leads, activities, campaigns, tasks, and notifications — is scoped strictly by backend role-based access control (Admin, Sales Manager, Sales Representative, Marketing Manager).',
    ],
  },
  terms: {
    title: 'Terms of Platform Use',
    body: [
      'MarketPulse is designed for academic demonstration, workflow evaluation, and B2B revenue pipeline education.',
      'Sample metrics shown in the landing page showcase are explicitly marked as demonstration records. Live workspaces persist data in your configured MongoDB database.',
      'Please avoid storing sensitive production credentials or real customer PII inside demonstration environments.',
    ],
  },
};

export function LandingFooter({ demoUrl }) {
  const [legalModal, setLegalModal] = useState(null);

  useEffect(() => {
    if (!legalModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLegalModal(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [legalModal]);

  const activeLegal = legalModal ? LEGAL_COPY[legalModal] : null;

  return (
    <footer className="bg-app-bg py-14 text-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-border pb-12 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <span className="text-base font-bold tracking-tight text-navy">
                MarketPulse
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-secondary">
              AI-Powered B2B Sales & Marketing Intelligence Platform helping revenue
              teams monitor accounts, evaluate buying intent signals, and align
              targeted campaigns with sales execution.
            </p>
            <p className="mt-4 font-mono text-xs text-ink-muted">
              Build. Analyze. Prioritize. Convert.
            </p>
          </div>

          {/* Product */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 text-secondary">
              <li>
                <a href="#product" className="hover:text-navy transition-colors">
                  Platform Modules
                </a>
              </li>
              <li>
                <a href="#workflow" className="hover:text-navy transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-navy transition-colors">
                  Core Features
                </a>
              </li>
              <li>
                <a href="#showcase" className="hover:text-navy transition-colors">
                  Workspace Preview
                </a>
              </li>
            </ul>
          </div>

          {/* Solutions & Access */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Solutions & Access
            </h3>
            <ul className="mt-4 space-y-2.5 text-secondary">
              <li>
                <Link to="/login" className="hover:text-navy transition-colors">
                  Sign In to Workspace
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-navy transition-colors">
                  Create Account
                </Link>
              </li>
              {demoUrl && (
                <li>
                  <a
                    href={demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-navy transition-colors"
                  >
                    AurumERP Demo Storefront
                  </a>
                </li>
              )}
              <li>
                <a href="#benefits" className="hover:text-navy transition-colors">
                  Business Benefits
                </a>
              </li>
            </ul>
          </div>

          {/* Governance */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Documentation
            </h3>
            <ul className="mt-4 space-y-2.5 text-secondary">
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="text-left hover:text-navy transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="text-left hover:text-navy transition-colors"
                >
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} MarketPulse. Educational B2B ABM & GTM Platform.</p>
          <p>MERN Architecture · MongoDB · Express · React · Node.js</p>
        </div>
      </div>

      {/* Accessible Privacy / Terms Dialog */}
      {activeLegal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <h2 id="legal-modal-title" className="text-lg font-semibold text-navy">
                {activeLegal.title}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-navy transition-colors"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-secondary">
              {activeLegal.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-contrast"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
