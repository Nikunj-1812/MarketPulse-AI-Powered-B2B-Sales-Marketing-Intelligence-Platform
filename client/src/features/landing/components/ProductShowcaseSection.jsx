import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { IntentBadge } from '@/components/ui/Badges';
import { ImageReveal } from '../motion/ImageReveal';
import { TextReveal } from '../motion/TextReveal';
import { MagneticButton } from '../motion/MagneticButton';
import { SHOWCASE_TABS } from '../landingData';

export function ProductShowcaseSection() {
  const { isAuthenticated } = useAuth();
  const [activeTabId, setActiveTabId] = useState(SHOWCASE_TABS[0].id);

  const activeTab =
    SHOWCASE_TABS.find((t) => t.id === activeTabId) || SHOWCASE_TABS[0];

  return (
    <section
      id="showcase"
      className="border-b border-border bg-app-bg py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              [05 / Workspace Experience]
            </p>
            <TextReveal
              as="h2"
              mode="words"
              className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08]"
            >
              See buying intent, pipelines, and campaigns in one calm interface.
            </TextReveal>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Workspace preview tabs">
            {SHOWCASE_TABS.map((tab) => {
              const selected = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTabId(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                    selected
                      ? 'bg-primary text-primary-contrast shadow-xs'
                      : 'border border-border bg-surface text-secondary hover:text-navy'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Framed Interactive Workspace Preview */}
        <ImageReveal className="mt-10 rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-sm">
          {/* App Window Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-border" />
              <span className="h-2.5 w-2.5 rounded-full bg-border" />
              <span className="h-2.5 w-2.5 rounded-full bg-border" />
              <span className="ml-2 font-mono text-xs text-ink-muted">
                marketpulse / workspace / {activeTab.id}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-app-bg px-2.5 py-1 text-[11px] font-medium text-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              Sample / Demonstration Workspace Preview
            </span>
          </div>

          <div key={activeTab.id} className="animate-[dropdownIn_220ms_ease-out]">
            {/* Sample KPI Strip */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {activeTab.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-border bg-app-bg p-4"
                >
                  <p className="text-xs font-medium text-ink-muted">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-navy tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-[11px] text-secondary">{kpi.note}</p>
                </div>
              ))}
            </div>

            {/* Sample Data Table */}
            <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-app-bg">
              <table className="min-w-full divide-y divide-border text-left text-sm">
                <thead>
                  <tr className="bg-surface-muted/70 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">Account / Signal</th>
                    <th className="px-4 py-3">Context</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Classification</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {activeTab.rows.map((row) => (
                    <tr
                      key={row.company}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="px-4 py-3.5 font-medium text-navy">
                        {row.company}
                      </td>
                      <td className="px-4 py-3.5 text-secondary">{row.segment}</td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-navy tabular-nums">
                        {row.score} / 100
                      </td>
                      <td className="px-4 py-3.5">
                        <IntentBadge score={row.score} />
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs font-medium text-secondary">
                        {row.stage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-ink-muted">
              Note: Values above illustrate MarketPulse structure. Sign in with a demo
              role or create an account to inspect live MongoDB records.
            </p>
            <MagneticButton
              to={isAuthenticated ? '/dashboard' : '/login'}
              variant="secondary"
              size="sm"
            >
              {isAuthenticated ? 'Go to Live Dashboard' : 'Sign In to Live Workspace'}
              <ArrowRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>
        </ImageReveal>
      </div>
    </section>
  );
}
