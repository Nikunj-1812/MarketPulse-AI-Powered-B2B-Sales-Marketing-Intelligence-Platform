import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DemoTrackingProvider } from '../DemoTrackingContext';
import { SiteLayout } from '../SiteLayout';
import {
  AboutPage,
  ContactPage,
  HomePage,
  PricingPage,
  ProductPage,
} from '../Pages';
import {
  getOrCreateSessionId,
  sendTrackingEvent,
  startNewDemoSession,
  triggerBrochureDownload,
} from '../tracker';

const DEMO_COMPANIES = [
  {
    _id: 'comp-1',
    name: 'Zaveri Heritage Jewels',
    location: 'Mumbai',
    demoVisitorKey: 'demo-zaveri',
    intentScore: 25,
    intentLevel: 'Low',
  },
  {
    _id: 'comp-2',
    name: 'Suvarna Craft Exports',
    location: 'Surat',
    demoVisitorKey: 'demo-suvarna',
    intentScore: 50,
    intentLevel: 'Medium',
  },
];

function renderStorefront(initialPath = '/') {
  return render(
    <DemoTrackingProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <SiteLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/product" element={<ProductPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Routes>
        </SiteLayout>
      </MemoryRouter>
    </DemoTrackingProvider>
  );
}

describe('AurumERP Demo Storefront Suite', () => {
  let fetchMock;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.classList.remove('dark');
    startNewDemoSession();

    fetchMock = vi.fn(async (url, opts = {}) => {
      if (String(url).includes('/activities/demo-companies')) {
        return {
          ok: true,
          json: async () => ({ data: { items: DEMO_COMPANIES } }),
        };
      }
      if (String(url).includes('/activities') && opts.method === 'POST') {
        const body = JSON.parse(opts.body);
        const bump =
          body.eventType === 'CONTACT_FORM_SUBMISSION'
            ? 30
            : body.eventType === 'PRICING_PAGE_VISIT'
              ? 20
              : body.eventType === 'BROCHURE_DOWNLOAD'
                ? 15
                : body.eventType === 'PRODUCT_PAGE_VISIT' || body.eventType === 'REPEATED_VISIT'
                  ? 10
                  : 5;
        return {
          ok: true,
          json: async () => ({
            data: {
              company: {
                _id: 'comp-1',
                name: 'Zaveri Heritage Jewels',
                intentScore: Math.min(100, 25 + bump),
                intentLevel: 25 + bump >= 70 ? 'High' : 25 + bump >= 40 ? 'Medium' : 'Low',
              },
              createdLeadId:
                body.eventType === 'CONTACT_FORM_SUBMISSION' ? 'lead-999' : null,
            },
          }),
        };
      }
      if (String(url).includes('/brochure/download')) {
        return {
          ok: true,
          headers: new Headers({ 'content-type': 'text/plain; charset=utf-8' }),
          blob: async () => new Blob(['AurumERP Brochure'], { type: 'text/plain' }),
        };
      }
      return { ok: false, status: 404 };
    });

    vi.stubGlobal('fetch', fetchMock);
    if (typeof URL.createObjectURL !== 'function') {
      URL.createObjectURL = vi.fn(() => 'blob:mock-brochure');
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-brochure');
    }
    if (typeof URL.revokeObjectURL !== 'function') {
      URL.revokeObjectURL = vi.fn();
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('navigates across Home, Product, Pricing, About, and Contact while emitting page-view signals', async () => {
    const user = userEvent.setup();
    renderStorefront('/');

    expect(
      await screen.findByRole('heading', { name: /precision metal accounting/i })
    ).toBeInTheDocument();

    // Homepage visit tracked
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/activities'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"eventType":"HOMEPAGE_VISIT"'),
        })
      );
    });

    // Product page
    await user.click(screen.getAllByRole('link', { name: /^product$/i })[0]);
    expect(
      await screen.findByRole('heading', { name: /purpose-built modules/i })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/activities'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"eventType":"PRODUCT_PAGE_VISIT"'),
        })
      );
    });

    // Pricing page with comparison matrix
    await user.click(screen.getAllByRole('link', { name: /^pricing$/i })[0]);
    expect(
      await screen.findByRole('heading', { name: /transparent licensing/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/capability comparison/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/activities'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"eventType":"PRICING_PAGE_VISIT"'),
        })
      );
    });

    // About page
    await user.click(screen.getAllByRole('link', { name: /^about$/i })[0]);
    expect(
      await screen.findByRole('heading', { name: /built alongside master jewellers/i })
    ).toBeInTheDocument();
  });

  it('opens and closes the mobile navigation drawer via button and Escape key', async () => {
    const user = userEvent.setup();
    renderStorefront('/');

    const openBtn = screen.getByRole('button', { name: /open navigation menu/i });
    await user.click(openBtn);
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('navigation', { name: /mobile navigation/i })
    ).not.toBeInTheDocument();
  });

  it('toggles Light and Dark themes and persists selection in localStorage', async () => {
    const user = userEvent.setup();
    renderStorefront('/');

    const themeBtns = screen.getAllByRole('button', { name: /switch to dark mode/i });
    await user.click(themeBtns[0]);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('marketpulse_demo_theme')).toBe('dark');

    const lightBtns = screen.getAllByRole('button', { name: /switch to light mode/i });
    await user.click(lightBtns[0]);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('marketpulse_demo_theme')).toBe('light');
  });

  it('validates Contact form inputs (required, email, phone) and submits tracked enquiry with lead feedback', async () => {
    const user = userEvent.setup();
    renderStorefront('/contact');

    await screen.findByRole('heading', { name: /book a tailored jewellery erp/i });

    // Submit empty
    await user.click(screen.getByRole('button', { name: /request erp walkthrough/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/full name and work email/i);

    // Invalid email
    await user.type(screen.getByLabelText(/full name/i), 'Vikram Rathore');
    await user.type(screen.getByLabelText(/work email/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /request erp walkthrough/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid work email/i);

    // Invalid phone
    await user.clear(screen.getByLabelText(/work email/i));
    await user.type(screen.getByLabelText(/work email/i), 'vikram@zaveri.example.com');
    await user.type(screen.getByLabelText(/phone number/i), 'abc');
    await user.click(screen.getByRole('button', { name: /request erp walkthrough/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid contact phone/i);

    // Valid submission
    await user.clear(screen.getByLabelText(/phone number/i));
    await user.type(screen.getByLabelText(/phone number/i), '+91 98200 11223');
    await user.click(screen.getByRole('button', { name: /request erp walkthrough/i }));

    expect(
      await screen.findByText(/enquiry received by aurumerp sales engineering/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/created a new website enquiry lead/i)).toBeInTheDocument();
  });

  it('prevents duplicate page-view POSTs within the same session and resets deduplication on new session', async () => {
    const sessionA = getOrCreateSessionId();
    const first = await sendTrackingEvent({
      demoVisitorKey: 'demo-zaveri',
      sessionId: sessionA,
      eventType: 'HOMEPAGE_VISIT',
      page: '/',
    });
    expect(first.ok).toBe(true);

    const postCountAfterFirst = fetchMock.mock.calls.filter(
      ([, o]) => o?.method === 'POST'
    ).length;

    // Second identical call in same session is deduplicated locally without extra fetch
    const duplicate = await sendTrackingEvent({
      demoVisitorKey: 'demo-zaveri',
      sessionId: sessionA,
      eventType: 'HOMEPAGE_VISIT',
      page: '/',
    });
    expect(duplicate.deduped).toBe(true);
    expect(
      fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST').length
    ).toBe(postCountAfterFirst);

    // New session clears dedup guard and sends fresh event
    const sessionB = startNewDemoSession();
    expect(sessionB).not.toBe(sessionA);
    const second = await sendTrackingEvent({
      demoVisitorKey: 'demo-zaveri',
      sessionId: sessionB,
      eventType: 'HOMEPAGE_VISIT',
      page: '/',
    });
    expect(second.ok).toBe(true);
    expect(
      fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST').length
    ).toBe(postCountAfterFirst + 1);
  });

  it('triggers brochure download with tracking and falls back cleanly when backend download fails', async () => {
    const onTracked = vi.fn();
    const result = await triggerBrochureDownload('demo-zaveri', onTracked);
    expect(result.ok).toBe(true);
    expect(result.filename).toBe('AurumERP-Jewellery-Product-Brochure.txt');
    expect(onTracked).toHaveBeenCalledTimes(1);

    // Simulate backend brochure endpoint failure -> client fallback still succeeds
    fetchMock.mockImplementationOnce(async () => ({
      ok: true,
      json: async () => ({ data: { company: DEMO_COMPANIES[0] } }),
    }));
    fetchMock.mockImplementationOnce(async () => ({ ok: false, status: 500 }));

    const fallbackRes = await triggerBrochureDownload('demo-zaveri');
    expect(fallbackRes.ok).toBe(true);
    expect(fallbackRes.fallback).toBe(true);
  });

  it('handles tracking API failure gracefully without breaking storefront and supports return-visit simulation', async () => {
    const user = userEvent.setup();
    renderStorefront('/');

    await screen.findByRole('combobox', { name: /select simulated company identity/i });

    // Trigger return visit simulation
    await user.click(screen.getByRole('button', { name: /simulate return visit/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/activities'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"eventType":"REPEATED_VISIT"'),
        })
      );
    });

    // Offline failure scenario: demo-companies fails -> offline badge renders without crash
    fetchMock.mockRejectedValue(new Error('Network down'));
    renderStorefront('/about');
    expect(await screen.findByText(/tracker offline/i)).toBeInTheDocument();
  });
});
