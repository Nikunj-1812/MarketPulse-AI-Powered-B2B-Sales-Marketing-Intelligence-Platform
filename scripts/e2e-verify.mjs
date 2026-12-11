import { chromium } from 'playwright-core';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = process.env.E2E_APP_URL || 'http://localhost:5173';
const DEMO_URL = process.env.E2E_DEMO_URL || 'http://localhost:5174';

const results = [];
const consoleErrors = [];
const pageErrors = [];
const serverErrors = [];

function record(name, pass, details = '') {
  results.push({ name, pass, details });
  const badge = pass ? 'PASS' : 'FAIL';
  console.log(`[${badge}] ${name}${details ? ` — ${details}` : ''}`);
}

async function checkOverflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
  }));
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  try {
    // =========================================================================
    // 1. DESKTOP (1440x900) — MARKETPULSE LANDING + AUTH + CRM WORKSPACES
    // =========================================================================
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Unauthenticated GET /api/auth/me on public LandingPage naturally returns 401
        if (!/status of 401/i.test(text)) {
          consoleErrors.push(`[desktop] ${text}`);
        }
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(`[desktop] ${err.message}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      } else if (res.status() >= 400 && !res.url().includes('/auth/me')) {
        consoleErrors.push(`[http-${res.status()}] ${res.url()}`);
      }
    });

    // Landing Page
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(850); // Allow one-shot preloader curtain to clear
    const h1Text = (await page.locator('h1').first().textContent())?.trim() || '';
    const landingOverflow = await checkOverflow(page);
    record(
      'Desktop Landing Page Render & Overflow',
      /TURN BUYING SIGNALS/i.test(h1Text) && landingOverflow.overflowPx === 0,
      `h1="${h1Text.slice(0, 45)}...", overflow=${landingOverflow.overflowPx}px`
    );

    // Privacy modal check
    await page.getByRole('button', { name: /privacy policy/i }).click();
    const modalVisible = await page
      .getByRole('dialog', { name: /privacy & educational data notice/i })
      .isVisible();
    await page.getByRole('button', { name: /close modal/i }).click();
    record('Desktop Landing Privacy Modal', modalVisible);

    // Login via Demo Access -> Admin (handles both auto-login and fill-then-submit modes)
    await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /demo access/i }).click();
    const demoDialog = page.getByRole('dialog', { name: /demo credentials/i });
    await demoDialog.waitFor({ state: 'visible' });
    await demoDialog.getByRole('button', { name: /admin@marketpulse/i }).click();
    await demoDialog.waitFor({ state: 'hidden' });
    await page.waitForTimeout(300);
    if (page.url().includes('/login')) {
      const signInBtn = page.getByRole('button', { name: /sign in to dashboard/i });
      if (await signInBtn.isVisible()) {
        await signInBtn.click();
      }
    }
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    const dashOverflow = await checkOverflow(page);
    record(
      'Admin Demo Login & Dashboard Load',
      page.url().includes('/dashboard') && dashOverflow.overflowPx === 0,
      `url=${page.url()}, overflow=${dashOverflow.overflowPx}px`
    );

    // Navigate CRM Modules
    const crmRoutes = [
      { path: '/companies', label: 'Companies Page' },
      { path: '/contacts', label: 'Contacts Page' },
      { path: '/leads', label: 'Leads Page' },
      { path: '/campaigns', label: 'Campaigns Page' },
      { path: '/tasks', label: 'Tasks Page' },
      { path: '/notifications', label: 'Notifications Page' },
    ];

    for (const r of crmRoutes) {
      await page.goto(`${APP_URL}${r.path}`, { waitUntil: 'networkidle' });
      const ov = await checkOverflow(page);
      const heading = await page.locator('h1, h2').first().textContent();
      record(
        `Desktop ${r.label}`,
        Boolean(heading && heading.trim().length > 0) && ov.overflowPx === 0,
        `heading="${heading?.trim().slice(0, 35)}", overflow=${ov.overflowPx}px`
      );
    }

    // Open first Company Details page to confirm timeline & score breakdown
    await page.goto(`${APP_URL}/companies`, { waitUntil: 'networkidle' });
    const companyLink = page.locator('a[href^="/companies/"]').first();
    const hasCompanyLink = (await companyLink.count()) > 0;
    let firstCompanyHref = '';
    if (hasCompanyLink) {
      firstCompanyHref = (await companyLink.getAttribute('href')) || '';
      await companyLink.click();
      await page.waitForURL('**/companies/*', { timeout: 10000 });
      const timelineTab = page.getByRole('button', { name: /activity timeline/i });
      await timelineTab.waitFor({ state: 'visible', timeout: 10000 });
      await timelineTab.click();
      const detailText = (await page.locator('main').textContent()) || '';
      record(
        'Company Details & Activity Timeline Load',
        /intent/i.test(detailText) && /activity/i.test(detailText),
        `route=${firstCompanyHref}`
      );
    } else {
      record('Company Details & Activity Timeline Load', false, 'No seeded company links found');
    }

    // =========================================================================
    // 2. DESKTOP — DEMO STOREFRONT E2E + TRACKING + BROCHURE + CONTACT ENQUIRY
    // =========================================================================
    await page.goto(DEMO_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const demoHomeOverflow = await checkOverflow(page);
    const companySelect = page.getByRole('combobox', {
      name: /select simulated company identity/i,
    });
    const hasDemoCompanies = await companySelect.isVisible();
    record(
      'Demo Storefront Homepage & Live Tracker Connection',
      hasDemoCompanies && demoHomeOverflow.overflowPx === 0,
      `connected=${hasDemoCompanies}, overflow=${demoHomeOverflow.overflowPx}px`
    );

    // Product & Pricing & About navigation
    await page.getByRole('link', { name: /^product$/i }).first().click();
    await page.waitForURL('**/product');
    await page.waitForLoadState('networkidle');
    record(
      'Demo Storefront Product Page & Tracking',
      await page.getByRole('heading', { name: /purpose-built modules/i }).isVisible()
    );

    await page.getByRole('link', { name: /^pricing$/i }).first().click();
    await page.waitForURL('**/pricing');
    await page.waitForLoadState('networkidle');
    record(
      'Demo Storefront Pricing Page & Comparison Matrix',
      await page.getByText(/capability comparison/i).isVisible()
    );

    await page.getByRole('link', { name: /^about$/i }).first().click();
    await page.waitForURL('**/about');
    record(
      'Demo Storefront About Page',
      await page.getByRole('heading', { name: /built alongside master jewellers/i }).isVisible()
    );

    // Real Brochure Download
    const downloadPromise = page.waitForEvent('download', { timeout: 10000 });
    await page.getByRole('button', { name: /^brochure$/i }).click();
    const download = await downloadPromise;
    const suggestedFile = download.suggestedFilename();
    record(
      'Demo Storefront Brochure Download',
      /AurumERP-Jewellery-Product-Brochure\.(txt|pdf)$/i.test(suggestedFile),
      `file=${suggestedFile}`
    );

    // Contact Form Submission (+30 Intent + Lead creation)
    await page.getByRole('link', { name: /^contact$/i }).first().click();
    await page.waitForURL('**/contact');
    await page.getByLabel(/full name/i).fill('E2E Verification Buyer');
    await page.getByLabel(/work email/i).fill('e2e.buyer@zaveri.example.com');
    await page.getByLabel(/phone number/i).fill('+91 98200 99887');
    await page.getByRole('button', { name: /request erp walkthrough/i }).click();
    await page
      .getByText(/enquiry received by aurumerp sales engineering/i)
      .waitFor({ state: 'visible', timeout: 10000 });
    const confirmationText = (await page.locator('main').textContent()) || '';
    record(
      'Demo Storefront Contact Enquiry -> Intent Score & Lead Creation',
      /MarketPulse updated/i.test(confirmationText),
      confirmationText.match(/(\d+\/100 \([A-Za-z]+ Intent\))/)?.[1] || 'submitted'
    );

    // Logout verification in MarketPulse
    await page.goto(`${APP_URL}/dashboard`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /account menu/i }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await page.waitForURL('**/login', { timeout: 10000 });
    record('Desktop Logout Flow', page.url().includes('/login'));

    await context.close();

    // =========================================================================
    // 3. MOBILE (390x844) — LANDING PAGE & DEMO STOREFRONT RESPONSIVENESS
    // =========================================================================
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('console', (msg) => {
      if (msg.type() === 'error' && !/status of 401/i.test(msg.text())) {
        consoleErrors.push(`[mobile] ${msg.text()}`);
      }
    });
    mobilePage.on('pageerror', (err) => {
      pageErrors.push(`[mobile] ${err.message}`);
    });

    await mobilePage.goto(APP_URL, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(850);
    const mobileLandingOv = await checkOverflow(mobilePage);
    await mobilePage.getByRole('button', { name: /open navigation menu/i }).click();
    const mobileNavVisible = await mobilePage
      .getByRole('navigation', { name: /mobile landing navigation/i })
      .isVisible();
    await mobilePage.keyboard.press('Escape');
    record(
      'Mobile (390x844) Landing Page Layout & Drawer',
      mobileLandingOv.overflowPx === 0 && mobileNavVisible,
      `overflow=${mobileLandingOv.overflowPx}px`
    );

    await mobilePage.goto(DEMO_URL, { waitUntil: 'networkidle' });
    const mobileDemoOv = await checkOverflow(mobilePage);
    await mobilePage.getByRole('button', { name: /open navigation menu/i }).click();
    const mobileDemoNav = await mobilePage
      .getByRole('navigation', { name: /mobile navigation/i })
      .isVisible();
    await mobilePage.keyboard.press('Escape');
    record(
      'Mobile (390x844) Demo Storefront Layout & Drawer',
      mobileDemoOv.overflowPx === 0 && mobileDemoNav,
      `overflow=${mobileDemoOv.overflowPx}px`
    );

    await mobileCtx.close();

    // Summary checks
    record('Zero Unhandled Page Errors', pageErrors.length === 0, pageErrors.join(' | '));
    record('Zero 5xx Backend Responses', serverErrors.length === 0, serverErrors.join(' | '));
    record('Zero Console Errors', consoleErrors.length === 0, consoleErrors.join(' | '));

    const failed = results.filter((r) => !r.pass);
    console.log(`\nE2E SUMMARY: ${results.length - failed.length}/${results.length} passed`);
    if (failed.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('E2E Runner Fatal Error:', err);
  process.exit(1);
});
