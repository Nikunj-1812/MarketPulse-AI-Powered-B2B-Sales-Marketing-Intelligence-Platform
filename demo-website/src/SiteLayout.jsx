import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  Download,
  ExternalLink,
  Gem,
  Moon,
  RotateCw,
  Sun,
} from 'lucide-react';
import { useDemoTracker } from './DemoTrackingContext';
import { triggerBrochureDownload } from './tracker';

export function SiteLayout({ children }) {
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem('marketpulse_demo_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    try {
      window.localStorage.setItem('marketpulse_demo_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);
  const {
    companies,
    selectedKey,
    selectedCompany,
    lastSignal,
    offlineMode,
    handleSelectCompany,
    simulateRepeatVisit,
    applyCompanyUpdate,
  } = useDemoTracker();

  const appUrl =
    import.meta.env.VITE_MARKETPULSE_APP_URL || 'http://localhost:5173';

  const handleBrochure = () => {
    triggerBrochureDownload(selectedKey, (data, label) => {
      applyCompanyUpdate(data?.company, label);
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Educational Demo Visitor Association Bar */}
      <div className="border-b border-stone-line bg-elevated px-4 py-2 text-xs text-obsidian">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-graphite" aria-hidden="true" />
            <span className="font-semibold">
              Educational Demo Visitor Identity:
            </span>

            {offlineMode ? (
              <span className="rounded bg-card border border-stone-line px-2 py-0.5 text-[11px] font-medium">
                Tracker Offline (Public Site Still Active)
              </span>
            ) : (
              <select
                aria-label="Select simulated company identity for MarketPulse tracking"
                value={selectedKey}
                onChange={(e) => handleSelectCompany(e.target.value)}
                className="rounded-md border border-stone-line bg-card px-2 py-1 text-xs font-medium text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obsidian"
              >
                {companies.map((c) => (
                  <option key={c.demoVisitorKey} value={c.demoVisitorKey}>
                    {c.name} ({c.location})
                  </option>
                ))}
              </select>
            )}

            {selectedCompany ? (
              <span className="rounded-md border border-stone-line bg-card px-2 py-0.5 font-semibold">
                Intent: {selectedCompany.intentScore}/100 ({selectedCompany.intentLevel})
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastSignal ? (
              <span className="text-[11px] text-graphite">
                Last tracked: <strong className="text-obsidian">{lastSignal}</strong>
              </span>
            ) : null}

            <button
              type="button"
              onClick={simulateRepeatVisit}
              disabled={offlineMode || !selectedKey}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-stone-line bg-card px-2.5 py-1 text-[11px] font-semibold text-obsidian hover:bg-paper disabled:opacity-50"
            >
              <RotateCw className="h-3 w-3" />
              Simulate Return Visit (+10)
            </button>

            <a
              href={
                selectedCompany
                  ? `${appUrl}/companies/${selectedCompany._id}`
                  : appUrl
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-obsidian hover:underline"
            >
              <span>View in MarketPulse</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Public Jewellery ERP Navigation */}
      <header className="border-b border-stone-line bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-obsidian text-obsidian-contrast">
              <Gem className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-obsidian">
                AurumERP
              </span>
              <span className="block text-[11px] text-graphite">
                Jewellery Manufacturing &amp; Retail Cloud
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 text-sm font-medium md:flex">
            {[
              { to: '/', label: 'Home' },
              { to: '/product', label: 'Product' },
              { to: '/pricing', label: 'Pricing' },
              { to: '/about', label: 'About' },
              { to: '/contact', label: 'Contact' },
            ].map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  isActive
                    ? 'font-semibold text-gold-accent'
                    : 'text-graphite hover:text-obsidian'
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setIsDark((v) => !v)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-line bg-card text-graphite transition hover:bg-elevated hover:text-obsidian"
            >
              {isDark ? <Sun className="h-4 w-4 text-obsidian" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleBrochure}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-line bg-card px-3 py-2 text-xs font-semibold text-obsidian transition hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obsidian"
            >
              <Download className="h-3.5 w-3.5 text-graphite" />
              Download Brochure
            </button>
            <Link
              to="/contact"
              className="rounded-lg bg-obsidian px-3.5 py-2 text-xs font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover"
            >
              Book ERP Demo
            </Link>
          </div>
        </div>

        {/* Mobile quick nav */}
        <nav aria-label="Mobile navigation" className="flex flex-wrap gap-4 border-t border-stone-line px-4 py-2 text-xs font-medium md:hidden">
          <NavLink to="/" end className="text-graphite hover:text-obsidian">Home</NavLink>
          <NavLink to="/product" className="text-graphite hover:text-obsidian">Product</NavLink>
          <NavLink to="/pricing" className="text-graphite hover:text-obsidian">Pricing</NavLink>
          <NavLink to="/about" className="text-graphite hover:text-obsidian">About</NavLink>
          <NavLink to="/contact" className="text-graphite hover:text-obsidian">Contact</NavLink>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-stone-line bg-card py-8 text-xs text-graphite">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <strong className="text-obsidian">AurumERP</strong> — Fictional B2B
            Jewellery ERP Demonstration Website for MarketPulse ABM Tracking.
          </div>
          <div className="flex gap-4">
            <Link to="/product" className="hover:underline">Product</Link>
            <Link to="/pricing" className="hover:underline">Pricing</Link>
            <Link to="/about" className="hover:underline">About</Link>
            <Link to="/contact" className="hover:underline">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
