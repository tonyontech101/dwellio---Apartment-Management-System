'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import { selectDashboardMetrics, type DashboardMetrics } from '@/lib/domain/metrics';
import { dwellioReducer, parseStoredState } from '@/lib/domain/reducer';
import { createSeedState } from '@/lib/domain/seed';
import type {
  AddConcernPayload,
  DwellioState,
  PropertyScope,
  RecordPaymentPayload,
  RevenuePeriod,
  ThemeMode,
  UpdateConcernPayload,
  UpdateUnitStatusPayload,
} from '@/lib/domain/types';

const STORAGE_KEY = 'dwellio.store.v1';
const THEME_KEY = 'dwellio.theme.v1';

export type ActiveSheet =
  | { type: 'record-payment'; invoiceId?: string }
  | { type: 'unit-inspector'; unitId: string }
  | { type: 'concern-inspector'; concernId: string }
  | { type: 'new-concern'; unitId?: string }
  | { type: 'transaction-receipt'; transactionId: string }
  | null;

interface DwellioContextValue {
  state: DwellioState;
  metrics: DashboardMetrics;
  scope: PropertyScope;
  setScope: (scope: PropertyScope) => void;
  period: RevenuePeriod;
  setPeriod: (period: RevenuePeriod) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  activeSheet: ActiveSheet;
  openSheet: (sheet: ActiveSheet) => void;
  closeSheet: () => void;
  recordPayment: (payload: RecordPaymentPayload) => void;
  updateConcern: (payload: UpdateConcernPayload) => void;
  addConcern: (payload: AddConcernPayload) => void;
  updateUnitStatus: (payload: UpdateUnitStatusPayload) => void;
  touchSync: () => void;
  resetDemoData: () => void;
}

const DwellioContext = createContext<DwellioContextValue | null>(null);

export function DwellioProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(dwellioReducer, undefined, createSeedState);
  const [hydrated, setHydrated] = useState(false);
  const [scope, setScope] = useState<PropertyScope>('all');
  const [period, setPeriod] = useState<RevenuePeriod>('monthly');
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  // Hydrate persisted state & theme safely after mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        dispatch({ type: 'HYDRATE_STATE', payload: parseStoredState(saved) });
      }
      const savedTheme = window.localStorage.getItem(THEME_KEY) as ThemeMode | null;
      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
        setThemeState(savedTheme);
      }
    } catch {
      // Ignore storage access errors (private mode / blocked storage)
    }
    setHydrated(true);
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  // Apply Apple HIG Light / Dark theme attribute
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: ThemeMode) => {
      if (mode === 'dark') {
        root.setAttribute('data-theme', 'dark');
      } else if (mode === 'light') {
        root.removeAttribute('data-theme');
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) root.setAttribute('data-theme', 'dark');
        else root.removeAttribute('data-theme');
      }
    };

    apply(theme);
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => apply('system');
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
  }, [theme]);

  const metrics = useMemo(
    () => selectDashboardMetrics(state, scope),
    [state, scope]
  );

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const openSheet = useCallback((sheet: ActiveSheet) => setActiveSheet(sheet), []);
  const closeSheet = useCallback(() => setActiveSheet(null), []);

  const recordPayment = useCallback((payload: RecordPaymentPayload) => {
    dispatch({ type: 'RECORD_PAYMENT', payload });
  }, []);

  const updateConcern = useCallback((payload: UpdateConcernPayload) => {
    dispatch({ type: 'UPDATE_CONCERN_STATUS', payload });
  }, []);

  const addConcern = useCallback((payload: AddConcernPayload) => {
    dispatch({ type: 'ADD_CONCERN', payload });
  }, []);

  const updateUnitStatus = useCallback((payload: UpdateUnitStatusPayload) => {
    dispatch({ type: 'UPDATE_UNIT_STATUS', payload });
  }, []);

  const touchSync = useCallback(() => {
    dispatch({ type: 'TOUCH_SYNC' });
  }, []);

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    dispatch({ type: 'RESET_DEMO_DATA' });
    setScope('all');
    setActiveSheet(null);
  }, []);

  const value = useMemo<DwellioContextValue>(
    () => ({
      state,
      metrics,
      scope,
      setScope,
      period,
      setPeriod,
      theme,
      setTheme,
      activeSheet,
      openSheet,
      closeSheet,
      recordPayment,
      updateConcern,
      addConcern,
      updateUnitStatus,
      touchSync,
      resetDemoData,
    }),
    [
      state,
      metrics,
      scope,
      period,
      theme,
      setTheme,
      activeSheet,
      openSheet,
      closeSheet,
      recordPayment,
      updateConcern,
      addConcern,
      updateUnitStatus,
      touchSync,
      resetDemoData,
    ]
  );

  return (
    <DwellioContext.Provider value={value}>{children}</DwellioContext.Provider>
  );
}

export function useDwellio(): DwellioContextValue {
  const ctx = useContext(DwellioContext);
  if (!ctx) {
    throw new Error('useDwellio must be used inside DwellioProvider');
  }
  return ctx;
}
