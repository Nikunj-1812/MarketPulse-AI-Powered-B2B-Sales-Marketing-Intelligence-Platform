import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Check,
  Download,
  ExternalLink,
  Gem,
  Menu,
  Moon,
  RotateCw,
  Sun,
  X,
} from 'lucide-react';
import { useDemoTracker } from './DemoTrackingContext';
import { triggerBrochureDownload } from './tracker';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/product', label: 'Product' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function SiteLayout({ children }) {
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem('marketpulse_demo_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [brochureDownloaded, setBrochureDownloaded] = useState(false);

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

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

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

  const handleBrochure = async () => {
    const res = await triggerBrochureDownload(selectedKey, (data, label) => {
      applyCompanyUpdate(data?.company, label);
    });
    if (res?.ok) {
      setBrochureDownloaded(true);
      window.setTimeout(() => setBrochureDownloaded(false), 2600);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper text-obsidian">
      {/* Transparent Educational Demo Visitor Identity Bar */}
      <div className="border-b border-stone-line bg-elevated px-4 py-2 text-xs text-obsidian">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-graphite" aria-hidden="true" />
            <span className="font-semibold">
              Demo Visitor Identity:
            </span>

            {offlineMode ? (
              <span className="rounded-md border border-stone-line bg-card px-2 py-0.5 text-[11px] font-medium text-graphite">
                Tracker Offline (Storefront Active)
              </span>
            ) : (
              <select
                aria-label="Select simulated company identity for MarketPulse tracking"
                value={selectedKey}
                onChange={(e) => handleSelectCompany(e.target.value)}
                className="rounded-md border border-stone-line bg-card px-2.5 py-1 text-xs font-medium text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite"
              >
                {companies.map((c) => (
                  <option key={c.demoVisitorKey} value={c.demoVisitorKey}>
                    {c.name} ({c.location})
                  </option>
                ))}
              </select>
            )}

            {selectedCompany ? (
              <span className="rounded-md border border-stone-line bg-card px-2.5 py-0.5 font-mono text-[11px] font-semibold text-obsidian">
                Intent: {selectedCompany.intentScore}/100 · {selectedCompany.intentLevel}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {lastSignal ? (
              <span className="hidden sm:inline text-[11px] text-graphite">
                Last signal: <strong className="text-obsidian">{lastSignal}</strong>
              </span>
            ) : null}

            <button
              type="button"
              onClick={simulateRepeatVisit}
              disabled={offlineMode || !selectedKey}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-stone-line bg-card px-2.5 py-1 text-[11px] font-semibold text-obsidian transition-colors hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50"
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
              className="inline-flex items-center gap-1 font-semibold text-obsidian underline-offset-2 hover:underline"
            >
              <span>Inspect in MarketPulse</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Commercial SaaS Navigation */}
      <header className="sticky top-0 z-30 border-b border-stone-line bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-obsidian text-obsidian-contrast">
              <Gem className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-obsidian sm:text-base">
                AurumERP
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-graphite">
                Jewellery Cloud ERP
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite ${
                    isActive
                      ? 'bg-elevated font-semibold text-obsidian'
                      : 'text-graphite hover:bg-elevated/60 hover:text-obsidian'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setIsDark((v) => !v)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-line bg-card text-graphite transition hover:bg-elevated hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite"
            >
              {isDark ? <Sun className="h-4 w-4 text-obsidian" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleBrochure}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-line bg-card px-3 text-xs font-semibold text-obsidian transition hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite"
            >
              {brochureDownloaded ? (
                <>
                  <Check className="h-3.5 w-3.5 text-obsidian" />
                  <span>Brochure Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-graphite" />
                  <span>Brochure</span>
                </>
              )}
            </button>

            <Link
              to="/contact"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-obsidian px-4 text-xs font-semibold text-obsidian-contrast transition hover:bg-obsidian-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite"
            >
              <span>Book Demo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setIsDark((v) => !v)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-line bg-card text-graphite"
            >
              {isDark ? <Sun className="h-4 w-4 text-obsidian" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-line bg-card text-obsidian"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Accessible Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-stone-line bg-card px-4 pb-5 pt-3 shadow-lg md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {NAV_ITEMS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-elevated font-semibold text-obsidian'
                        : 'text-graphite hover:bg-elevated/60 hover:text-obsidian'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-stone-line pt-4">
              <button
                type="button"
                onClick={() => {
                  handleBrochure();
                  setMobileOpen(false);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-stone-line bg-card px-4 py-2.5 text-xs font-semibold text-obsidian"
              >
                <Download className="h-3.5 w-3.5" />
                Download ERP Brochure
              </button>
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-obsidian px-4 py-2.5 text-xs font-semibold text-obsidian-contrast"
              >
                Book ERP Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Commercial Footer */}
      <footer className="border-t border-stone-line bg-card py-12 text-xs text-graphite">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 border-b border-stone-line pb-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-obsidian text-obsidian-contrast">
                  <Gem className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-bold text-obsidian">AurumERP</span>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-graphite">
                Specialized Cloud ERP for jewellery manufacturers, bullion &amp; diamond
                wholesalers, and multi-branch retailers. Connected live to MarketPulse
                B2B Sales &amp; Marketing Intelligence.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-obsidian">
                Storefront
              </h3>
              <ul className="mt-3 space-y-2">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-obsidian transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-obsidian">
                MarketPulse Integration
              </h3>
              <p className="mt-3 leading-relaxed text-graphite">
                Educational ABM storefront. Page views, brochure downloads, return
                sessions, and enquiries transmit transparent signals using the simulated
                company selector above — never covert IP identification.
              </p>
              <a
                href={appUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 font-semibold text-obsidian hover:underline"
              >
                <span>Open MarketPulse Platform</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} AurumERP · MarketPulse Educational Demo Storefront.</p>
            <p className="font-mono text-[11px]">Build. Analyze. Prioritize. Convert.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
