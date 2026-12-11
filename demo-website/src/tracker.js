const API_URL = import.meta.env.VITE_MARKETPULSE_API_URL || '/api';

const VISITOR_STORAGE_KEY = 'aurum_demo_visitor_id';
const SESSION_STORAGE_KEY = 'aurum_demo_session_id';
const COMPANY_KEY_STORAGE = 'aurum_demo_company_key';

// In-memory deduplication guard prevents React 19 StrictMode double-renders
// from firing duplicate page-view requests within the same active session.
const PAGE_VIEW_EVENTS = new Set([
  'HOMEPAGE_VISIT',
  'PRODUCT_PAGE_VISIT',
  'PRICING_PAGE_VISIT',
]);
const sentPageKeys = new Set();

function randomId(prefix) {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

export function getOrCreateVisitorId() {
  try {
    let vid = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!vid) {
      vid = randomId('vis');
      localStorage.setItem(VISITOR_STORAGE_KEY, vid);
    }
    return vid;
  } catch {
    return randomId('vis');
  }
}

export function getOrCreateSessionId() {
  try {
    let sid = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!sid) {
      sid = randomId('sess');
      sessionStorage.setItem(SESSION_STORAGE_KEY, sid);
    }
    return sid;
  } catch {
    return randomId('sess');
  }
}

export function startNewDemoSession() {
  const next = randomId('sess');
  sentPageKeys.clear();
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, next);
  } catch {
    // Ignore storage error
  }
  return next;
}

export function getStoredDemoCompanyKey() {
  try {
    return localStorage.getItem(COMPANY_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredDemoCompanyKey(key) {
  try {
    localStorage.setItem(COMPANY_KEY_STORAGE, key);
  } catch {
    // Ignore storage error
  }
}

export async function fetchDemoCompanies() {
  try {
    const res = await fetch(`${API_URL}/activities/demo-companies`);
    if (!res.ok) return [];
    const json = await res.json();
    return json.data?.items || [];
  } catch {
    return [];
  }
}

/**
 * Sends a tracked interaction to MarketPulse.
 * Never throws: tracking failures are caught safely so the public website never breaks.
 */
export async function sendTrackingEvent({
  demoVisitorKey,
  eventType,
  page,
  sessionId,
  metadata = {},
  idempotencyKey,
}) {
  if (!demoVisitorKey) {
    return { ok: false, skipped: true };
  }

  const activeSession = sessionId || getOrCreateSessionId();
  const visitorId = getOrCreateVisitorId();
  const isPageView = PAGE_VIEW_EVENTS.has(eventType);

  const deterministicKey = `${demoVisitorKey}:${activeSession}:${eventType}:${page}`;
  if (isPageView && !idempotencyKey) {
    if (sentPageKeys.has(deterministicKey)) {
      return { ok: true, deduped: true };
    }
    sentPageKeys.add(deterministicKey);
  }

  const key =
    idempotencyKey ||
    (isPageView
      ? deterministicKey
      : `${deterministicKey}:${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`);

  try {
    const res = await fetch(`${API_URL}/activities`, {
      method: 'POST',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'MarketPulseClient',
      },
      body: JSON.stringify({
        demoVisitorKey,
        visitorId,
        sessionId: activeSession,
        eventType,
        page,
        idempotencyKey: key,
        metadata,
      }),
    });

    if (!res.ok) {
      if (isPageView) sentPageKeys.delete(deterministicKey);
      return { ok: false, status: res.status };
    }

    const json = await res.json();
    return { ok: true, data: json.data };
  } catch {
    if (isPageView) sentPageKeys.delete(deterministicKey);
    return { ok: false, offline: true };
  }
}

let brochureInFlight = false;

export async function triggerBrochureDownload(demoVisitorKey, onTracked) {
  if (brochureInFlight) return { ok: false, busy: true };
  brochureInFlight = true;

  try {
    const trackResult = await sendTrackingEvent({
      demoVisitorKey,
      eventType: 'BROCHURE_DOWNLOAD',
      page: '/brochure',
      metadata: { brochure: 'AurumERP-Jewellery-Product-Brochure' },
    });

    if (onTracked && trackResult.ok) {
      onTracked(trackResult.data, 'Brochure Download (+15)');
    }

    try {
      const res = await fetch(`${API_URL}/brochure/download`);
      if (!res.ok) throw new Error('Fallback to client brochure');
      const contentType = res.headers.get('content-type') || '';
      const isPdf = contentType.includes('application/pdf');
      const filename = isPdf
        ? 'AurumERP-Jewellery-Product-Brochure.pdf'
        : 'AurumERP-Jewellery-Product-Brochure.txt';
      const blob = await res.blob();
      downloadBlob(blob, filename);
      return { ok: true, filename, tracked: trackResult.ok };
    } catch {
      const fallbackText = [
        'AURUM ERP — CLOUD ERP FOR JEWELLERY MANUFACTURERS, WHOLESALERS & RETAILERS',
        'Product Architecture & Capability Brochure (Educational Demo Copy)',
        '---------------------------------------------------------------------------',
        '1. Karat & Fine-Metal Purity Accounting (14K, 18K, 22K, 24K, Platinum)',
        '2. Karigar Job-Work, Casting Trees & Dust Recovery Controls',
        '3. BIS Hallmarking HUID Compliance & GST Retail POS Billing',
        '4. RFID Tray Stocktake & Multi-Branch Vault Reconciliation',
        '',
        'Powered by MarketPulse B2B Sales & Marketing Intelligence Platform',
      ].join('\n');
      const blob = new Blob([fallbackText], { type: 'text/plain;charset=utf-8' });
      downloadBlob(blob, 'AurumERP-Jewellery-Product-Brochure.txt');
      return {
        ok: true,
        filename: 'AurumERP-Jewellery-Product-Brochure.txt',
        tracked: trackResult.ok,
        fallback: true,
      };
    }
  } finally {
    brochureInFlight = false;
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
