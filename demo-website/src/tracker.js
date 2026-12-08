const API_URL = import.meta.env.VITE_MARKETPULSE_API_URL || '/api';

const VISITOR_STORAGE_KEY = 'aurum_demo_visitor_id';
const SESSION_STORAGE_KEY = 'aurum_demo_session_id';
const COMPANY_KEY_STORAGE = 'aurum_demo_company_key';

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
  const key =
    idempotencyKey ||
    `${demoVisitorKey}:${activeSession}:${eventType}:${page}:${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;

  try {
    const res = await fetch(`${API_URL}/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      return { ok: false, status: res.status };
    }

    const json = await res.json();
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, offline: true };
  }
}

export async function triggerBrochureDownload(demoVisitorKey, onTracked) {
  const trackResult = await sendTrackingEvent({
    demoVisitorKey,
    eventType: 'BROCHURE_DOWNLOAD',
    page: '/brochure',
    metadata: { brochure: 'AurumERP-Jewellery-Product-Brochure' },
  });

  if (onTracked && trackResult.ok) {
    onTracked(trackResult.data, 'BROCHURE_DOWNLOAD (+15)');
  }

  // Attempt backend brochure download; fall back to client blob so brochure always downloads
  try {
    const res = await fetch(`${API_URL}/brochure/download`);
    if (!res.ok) throw new Error('Fallback to client brochure');
    const blob = await res.blob();
    downloadBlob(blob, 'AurumERP-Jewellery-Product-Brochure.txt');
  } catch {
    const fallbackText =
      'AurumERP — Fine-Metal, Hallmarking & Retail POS Cloud ERP Brochure (Educational Demo Copy)\n';
    const blob = new Blob([fallbackText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'AurumERP-Jewellery-Product-Brochure.txt');
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
