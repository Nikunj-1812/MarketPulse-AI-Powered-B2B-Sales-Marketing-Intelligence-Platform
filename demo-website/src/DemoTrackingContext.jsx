import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchDemoCompanies,
  getOrCreateSessionId,
  getStoredDemoCompanyKey,
  sendTrackingEvent,
  setStoredDemoCompanyKey,
  startNewDemoSession,
} from './tracker';

const DemoTrackingContext = createContext(null);

export function DemoTrackingProvider({ children }) {
  const [companies, setCompanies] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [sessionId, setSessionId] = useState(() => getOrCreateSessionId());
  const [lastSignal, setLastSignal] = useState('');
  const [offlineMode, setOfflineMode] = useState(false);

  useEffect(() => {
    let active = true;
    const urlParams = new URLSearchParams(window.location.search);
    const paramKey = urlParams.get('demoCompany');

    fetchDemoCompanies().then((list) => {
      if (!active) return;
      if (!list.length) {
        setOfflineMode(true);
        return;
      }
      setOfflineMode(false);
      setCompanies(list);

      const stored = getStoredDemoCompanyKey();
      const matchParam = paramKey && list.find((c) => c.demoVisitorKey === paramKey);
      const matchStored = stored && list.find((c) => c.demoVisitorKey === stored);
      const chosen =
        matchParam?.demoVisitorKey ||
        matchStored?.demoVisitorKey ||
        list[0].demoVisitorKey;

      setSelectedKey(chosen);
      setStoredDemoCompanyKey(chosen);
    });

    return () => {
      active = false;
    };
  }, []);

  const applyCompanyUpdate = useCallback((updatedCompany, signalText) => {
    if (signalText) setLastSignal(signalText);
    if (!updatedCompany) return;
    setCompanies((prev) =>
      prev.map((c) =>
        String(c._id) === String(updatedCompany._id)
          ? {
              ...c,
              intentScore: updatedCompany.intentScore,
              intentLevel: updatedCompany.intentLevel,
            }
          : c
      )
    );
  }, []);

  const trackEvent = useCallback(
    async ({ eventType, page, metadata = {}, label }) => {
      if (!selectedKey) return { ok: false };
      const res = await sendTrackingEvent({
        demoVisitorKey: selectedKey,
        sessionId,
        eventType,
        page,
        metadata,
      });
      if (res.ok && res.data) {
        setOfflineMode(false);
        applyCompanyUpdate(res.data.company, label || eventType);
      } else if (res.offline) {
        setOfflineMode(true);
      }
      return res;
    },
    [selectedKey, sessionId, applyCompanyUpdate]
  );

  const simulateRepeatVisit = useCallback(async () => {
    const nextSess = startNewDemoSession();
    setSessionId(nextSess);
    if (!selectedKey) return;
    const res = await sendTrackingEvent({
      demoVisitorKey: selectedKey,
      sessionId: nextSess,
      eventType: 'REPEATED_VISIT',
      page: window.location.pathname || '/',
      metadata: { simulatedReturnSession: true },
    });
    if (res.ok && res.data) {
      applyCompanyUpdate(res.data.company, 'Repeated Visit Session');
    }
  }, [selectedKey, applyCompanyUpdate]);

  const handleSelectCompany = (nextKey) => {
    setSelectedKey(nextKey);
    setStoredDemoCompanyKey(nextKey);
    const nextSess = startNewDemoSession();
    setSessionId(nextSess);
    setLastSignal('Switched demo company identity');
  };

  const selectedCompany =
    companies.find((c) => c.demoVisitorKey === selectedKey) || null;

  return (
    <DemoTrackingContext.Provider
      value={{
        companies,
        selectedKey,
        selectedCompany,
        sessionId,
        lastSignal,
        offlineMode,
        handleSelectCompany,
        trackEvent,
        simulateRepeatVisit,
        applyCompanyUpdate,
      }}
    >
      {children}
    </DemoTrackingContext.Provider>
  );
}

export function useDemoTracker() {
  const ctx = useContext(DemoTrackingContext);
  if (!ctx) {
    throw new Error('useDemoTracker must be used within DemoTrackingProvider');
  }
  return ctx;
}
