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
import {
  selectAdminMetrics,
  type AdminPlatformMetrics,
} from '@/lib/domain/admin-metrics';
import {
  authenticateUser,
  getRoleHomeRoute,
  parseStoredSession,
  type AuthSession,
} from '@/lib/domain/auth';
import {
  selectFinancialMetrics,
  type FinancialMetrics,
} from '@/lib/domain/financial-metrics';
import { selectDashboardMetrics, type DashboardMetrics } from '@/lib/domain/metrics';
import { getLeaseRecipients } from '@/lib/domain/lease-documents';
import { getPlanById } from '@/lib/domain/plans';
import {
  selectStaffMetrics,
  selectTenantMetrics,
  type StaffPortalMetrics,
  type TenantPortalMetrics,
} from '@/lib/domain/portal-metrics';
import { dwellioReducer, parseStoredState } from '@/lib/domain/reducer';
import { createSeedState } from '@/lib/domain/seed';
import type {
  AddConcernPayload,
  AddExpensePayload,
  AddInvoiceLineItemPayload,
  DepositEntry,
  AddPropertyPayload,
  AddStaffPayload,
  AddTenantPayload,
  AddUnitPayload,
  AdminAddClientPayload,
  AdminUpdateClientPlanPayload,
  AdminUpdateClientStatusPayload,
  ChangePlanPayload,
  CreateCustomInvoicePayload,
  DeleteExpensePayload,
  DwellioState,
  LeaseDocument,
  EndLeasePayload,
  GenerateBillsPayload,
  PropertyScope,
  RecordPaymentPayload,
  RejectPaymentSubmissionPayload,
  RemoveInvoiceLineItemPayload,
  RevenuePeriod,
  SendInvoiceReminderPayload,
  SendNotificationPayload,
  SendOverdueAlertsPayload,
  SubmitTenantPaymentPayload,
  SubscriptionPlan,
  ThemeMode,
  UpdateConcernPayload,
  UpdatePropertyPayload,
  UpdateStaffPayload,
  UpdateUnitPayload,
  UpdateUnitStatusPayload,
  VerifyPaymentSubmissionPayload,
} from '@/lib/domain/types';

const STORAGE_KEY = 'dwellio.store.v4';
const AUTH_KEY = 'dwellio.auth.v1';
const THEME_KEY = 'dwellio.theme.v1';
const DEFAULT_STAFF_ID = 'staff-01';
const DEFAULT_TENANT_ID = 'ten-09'; // Marco Villanueva (Acacia Unit 204)

export type SignInResult =
  | { ok: true; session: AuthSession; homeRoute: string }
  | { ok: false; error: string };

export type ActiveSheet =
  | { type: 'record-payment'; invoiceId?: string }
  | { type: 'unit-inspector'; unitId: string }
  | { type: 'concern-inspector'; concernId: string }
  | { type: 'new-concern'; unitId?: string }
  | { type: 'transaction-receipt'; transactionId: string }
  | { type: 'property-form'; propertyId?: string }
  | { type: 'unit-form'; propertyId?: string; unitId?: string }
  | { type: 'add-tenant'; unitId?: string }
  | { type: 'tenant-inspector'; tenantId: string }
  | { type: 'generate-bills' }
  | { type: 'invoice-soa'; invoiceId: string }
  | { type: 'create-invoice'; tenantId?: string }
  | { type: 'add-expense' }
  | { type: 'send-notification' }
  | { type: 'staff-form'; staffId?: string }
  | null;

export interface DwellioContextValue {
  session: AuthSession | null;
  authReady: boolean;
  signIn: (username: string, password: string) => SignInResult;
  signOut: () => void;
  state: DwellioState;
  metrics: DashboardMetrics;
  financialMetrics: FinancialMetrics;
  staffMetrics: StaffPortalMetrics | null;
  tenantMetrics: TenantPortalMetrics | null;
  adminMetrics: AdminPlatformMetrics;
  activePlan: SubscriptionPlan;
  activeTenantsCount: number;
  unreadNotificationsCount: number;
  pendingVerificationsCount: number;
  scope: PropertyScope;
  setScope: (scope: PropertyScope) => void;
  activeStaffId: string;
  setActiveStaffId: (staffId: string) => void;
  activeTenantId: string;
  setActiveTenantId: (tenantId: string) => void;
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
  addProperty: (payload: AddPropertyPayload) => void;
  updateProperty: (payload: UpdatePropertyPayload) => void;
  addUnit: (payload: AddUnitPayload) => void;
  updateUnit: (payload: UpdateUnitPayload) => void;
  addTenant: (payload: AddTenantPayload) => void;
  endLease: (payload: EndLeasePayload) => void;
  generateBills: (payload: GenerateBillsPayload) => void;
  addInvoiceLineItem: (payload: AddInvoiceLineItemPayload) => void;
  removeInvoiceLineItem: (payload: RemoveInvoiceLineItemPayload) => void;
  createCustomInvoice: (payload: CreateCustomInvoicePayload) => void;
  sendInvoiceReminder: (payload: SendInvoiceReminderPayload) => void;
  markExpensePaid: (expenseId: string) => void;
  recordDeposit: (entry: Omit<DepositEntry, 'id'>) => void;
  addExpense: (payload: AddExpensePayload) => void;
  deleteExpense: (payload: DeleteExpensePayload) => void;
  sendNotification: (payload: SendNotificationPayload) => void;
  sendOverdueAlerts: (payload: SendOverdueAlertsPayload) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  addStaff: (payload: AddStaffPayload) => void;
  updateStaff: (payload: UpdateStaffPayload) => void;
  changePlan: (payload: ChangePlanPayload) => void;
  submitTenantPayment: (payload: SubmitTenantPaymentPayload) => void;
  verifyPaymentSubmission: (payload: VerifyPaymentSubmissionPayload) => void;
  rejectPaymentSubmission: (payload: RejectPaymentSubmissionPayload) => void;
  adminAddClient: (payload: AdminAddClientPayload) => void;
  adminUpdateClientPlan: (payload: AdminUpdateClientPlanPayload) => void;
  adminUpdateClientStatus: (payload: AdminUpdateClientStatusPayload) => void;
  saveLeaseDocument: (document: LeaseDocument<string | null>) => string | null;
  exportBackupJson: () => void;
  touchSync: () => void;
  resetDemoData: () => void;
}

const DwellioContext = createContext<DwellioContextValue | null>(null);

export function DwellioProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(dwellioReducer, undefined, createSeedState);
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [scope, setScope] = useState<PropertyScope>('all');
  const [activeStaffIdState, setActiveStaffIdState] = useState<string>(DEFAULT_STAFF_ID);
  const [activeTenantIdState, setActiveTenantIdState] = useState<string>(DEFAULT_TENANT_ID);
  const [period, setPeriod] = useState<RevenuePeriod>('monthly');
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  // Hydrate persisted state, auth session & theme safely after mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        dispatch({ type: 'HYDRATE_STATE', payload: parseStoredState(saved) });
      }
      const savedSession = parseStoredSession(window.localStorage.getItem(AUTH_KEY));
      if (savedSession) {
        setSession(savedSession);
        if (savedSession.staffId) setActiveStaffIdState(savedSession.staffId);
        if (savedSession.tenantId) setActiveTenantIdState(savedSession.tenantId);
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

  const activeStaffId = useMemo(() => {
    const preferred =
      session?.role === 'staff' && session.staffId
        ? session.staffId
        : activeStaffIdState;
    if (state.staff.some((s) => s.id === preferred)) {
      return preferred;
    }
    return state.staff[0]?.id ?? DEFAULT_STAFF_ID;
  }, [state.staff, session, activeStaffIdState]);

  const activeTenantId = useMemo(() => {
    const preferred =
      session?.role === 'tenant' && session.tenantId
        ? session.tenantId
        : activeTenantIdState;
    if (state.tenants.some((t) => t.id === preferred)) {
      return preferred;
    }
    return (
      state.tenants.find((t) => t.status === 'active')?.id ??
      state.tenants[0]?.id ??
      DEFAULT_TENANT_ID
    );
  }, [state.tenants, session, activeTenantIdState]);

  const metrics = useMemo(
    () => selectDashboardMetrics(state, scope),
    [state, scope]
  );

  const financialMetrics = useMemo(
    () => selectFinancialMetrics(state, scope),
    [state, scope]
  );

  const staffMetrics = useMemo(
    () => selectStaffMetrics(state, activeStaffId),
    [state, activeStaffId]
  );

  const tenantMetrics = useMemo(
    () => selectTenantMetrics(state, activeTenantId),
    [state, activeTenantId]
  );

  const adminMetrics = useMemo(() => selectAdminMetrics(state), [state]);

  const activePlan = useMemo(
    () => getPlanById(state.subscription.planId),
    [state.subscription.planId]
  );

  const activeTenantsCount = useMemo(
    () => state.tenants.filter((t) => t.status === 'active').length,
    [state.tenants]
  );

  const unreadNotificationsCount = useMemo(
    () =>
      state.notifications.filter(
        (n) => !n.read && (scope === 'all' || n.propertyId === 'all' || n.propertyId === scope)
      ).length,
    [state.notifications, scope]
  );

  const pendingVerificationsCount = useMemo(
    () =>
      state.paymentSubmissions.filter(
        (s) =>
          s.status === 'pending_verification' &&
          (scope === 'all' || s.propertyId === scope)
      ).length,
    [state.paymentSubmissions, scope]
  );

  const setActiveStaffId = useCallback((staffId: string) => {
    setActiveStaffIdState(staffId);
  }, []);

  const setActiveTenantId = useCallback((tenantId: string) => {
    setActiveTenantIdState(tenantId);
  }, []);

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

  const addProperty = useCallback((payload: AddPropertyPayload) => {
    dispatch({ type: 'ADD_PROPERTY', payload });
  }, []);

  const updateProperty = useCallback((payload: UpdatePropertyPayload) => {
    dispatch({ type: 'UPDATE_PROPERTY', payload });
  }, []);

  const addUnit = useCallback((payload: AddUnitPayload) => {
    dispatch({ type: 'ADD_UNIT', payload });
  }, []);

  const updateUnit = useCallback((payload: UpdateUnitPayload) => {
    dispatch({ type: 'UPDATE_UNIT', payload });
  }, []);

  const addTenant = useCallback((payload: AddTenantPayload) => {
    dispatch({ type: 'ADD_TENANT', payload });
  }, []);

  const endLease = useCallback((payload: EndLeasePayload) => {
    dispatch({ type: 'END_LEASE', payload });
  }, []);

  const generateBills = useCallback((payload: GenerateBillsPayload) => {
    dispatch({ type: 'GENERATE_BILLS', payload });
  }, []);

  const addInvoiceLineItem = useCallback((payload: AddInvoiceLineItemPayload) => {
    dispatch({ type: 'ADD_INVOICE_LINE_ITEM', payload });
  }, []);

  const removeInvoiceLineItem = useCallback(
    (payload: RemoveInvoiceLineItemPayload) => {
      dispatch({ type: 'REMOVE_INVOICE_LINE_ITEM', payload });
    },
    []
  );

  const createCustomInvoice = useCallback(
    (payload: CreateCustomInvoicePayload) => {
      dispatch({ type: 'CREATE_CUSTOM_INVOICE', payload });
    },
    []
  );

  const sendInvoiceReminder = useCallback(
    (payload: SendInvoiceReminderPayload) => {
      dispatch({ type: 'SEND_INVOICE_REMINDER', payload });
    },
    []
  );

  const markExpensePaid = useCallback((expenseId: string) => {
    dispatch({ type: 'MARK_EXPENSE_PAID', payload: { expenseId } });
  }, []);

  const recordDeposit = useCallback((payload: Omit<DepositEntry, 'id'>) => {
    dispatch({ type: 'RECORD_DEPOSIT', payload });
  }, []);

  const addExpense = useCallback((payload: AddExpensePayload) => {
    dispatch({ type: 'ADD_EXPENSE', payload });
  }, []);

  const deleteExpense = useCallback((payload: DeleteExpensePayload) => {
    dispatch({ type: 'DELETE_EXPENSE', payload });
  }, []);

  const sendNotification = useCallback((payload: SendNotificationPayload) => {
    dispatch({ type: 'SEND_NOTIFICATION', payload });
  }, []);

  const sendOverdueAlerts = useCallback((payload: SendOverdueAlertsPayload) => {
    dispatch({ type: 'SEND_OVERDUE_ALERTS', payload });
  }, []);

  const markNotificationRead = useCallback((notificationId: string) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: { notificationId } });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' });
  }, []);

  const addStaff = useCallback((payload: AddStaffPayload) => {
    dispatch({ type: 'ADD_STAFF', payload });
  }, []);

  const updateStaff = useCallback((payload: UpdateStaffPayload) => {
    dispatch({ type: 'UPDATE_STAFF', payload });
  }, []);

  const changePlan = useCallback((payload: ChangePlanPayload) => {
    dispatch({ type: 'CHANGE_PLAN', payload });
  }, []);

  const submitTenantPayment = useCallback((payload: SubmitTenantPaymentPayload) => {
    dispatch({ type: 'SUBMIT_TENANT_PAYMENT', payload });
  }, []);

  const verifyPaymentSubmission = useCallback(
    (payload: VerifyPaymentSubmissionPayload) => {
      dispatch({ type: 'VERIFY_PAYMENT_SUBMISSION', payload });
    },
    []
  );

  const rejectPaymentSubmission = useCallback(
    (payload: RejectPaymentSubmissionPayload) => {
      dispatch({ type: 'REJECT_PAYMENT_SUBMISSION', payload });
    },
    []
  );

  const adminAddClient = useCallback((payload: AdminAddClientPayload) => {
    dispatch({ type: 'ADMIN_ADD_CLIENT', payload });
  }, []);

  const adminUpdateClientPlan = useCallback(
    (payload: AdminUpdateClientPlanPayload) => {
      dispatch({ type: 'ADMIN_UPDATE_CLIENT_PLAN', payload });
    },
    []
  );

  const adminUpdateClientStatus = useCallback(
    (payload: AdminUpdateClientStatusPayload) => {
      dispatch({ type: 'ADMIN_UPDATE_CLIENT_STATUS', payload });
    },
    []
  );

  const saveLeaseDocument = useCallback((document: LeaseDocument<string | null>) => {
    if (session?.role !== 'owner') return 'Only owners can manage lease documents.';
    if (document.published) {
      const eligible = new Set(getLeaseRecipients(state, document.tenantId).map((recipient) => recipient.id));
      if (!document.recipientIds?.length || document.recipientIds.some((id) => !eligible.has(id))) {
        return 'Select at least one eligible lease recipient.';
      }
    }
    const action = { type: 'SAVE_LEASE_DOCUMENT', payload: document } as const;
    const next = dwellioReducer(state, action);
    if (next === state) return 'This lease record is no longer available.';
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      return 'The browser could not save this document. Try a smaller PDF or check your browser storage settings.';
    }
    dispatch(action);
    return null;
  }, [session, state]);

  const exportBackupJson = useCallback(() => {
    if (typeof window === 'undefined') return;
    const payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 3,
      data: state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dwellio-backup-${state.referenceDate}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }, [state]);

  const signIn = useCallback((username: string, password: string): SignInResult => {
    const nextSession = authenticateUser(username, password);
    if (!nextSession) {
      return { ok: false, error: 'Invalid username or password.' };
    }
    setSession(nextSession);
    setScope('all');
    setActiveSheet(null);
    if (nextSession.staffId) setActiveStaffIdState(nextSession.staffId);
    if (nextSession.tenantId) setActiveTenantIdState(nextSession.tenantId);
    try {
      window.localStorage.setItem(AUTH_KEY, JSON.stringify(nextSession));
    } catch {
      // Ignore storage errors
    }
    return {
      ok: true,
      session: nextSession,
      homeRoute: getRoleHomeRoute(nextSession.role),
    };
  }, []);

  const signOut = useCallback(() => {
    setSession(null);
    setActiveSheet(null);
    try {
      window.localStorage.removeItem(AUTH_KEY);
    } catch {
      // Ignore storage errors
    }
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
    setActiveStaffIdState(session?.staffId ?? DEFAULT_STAFF_ID);
    setActiveTenantIdState(session?.tenantId ?? DEFAULT_TENANT_ID);
    setActiveSheet(null);
  }, [session]);

  const value = useMemo<DwellioContextValue>(
    () => ({
      session,
      authReady: hydrated,
      signIn,
      signOut,
      state,
      metrics,
      financialMetrics,
      staffMetrics,
      tenantMetrics,
      adminMetrics,
      activePlan,
      activeTenantsCount,
      unreadNotificationsCount,
      pendingVerificationsCount,
      scope,
      setScope,
      activeStaffId,
      setActiveStaffId,
      activeTenantId,
      setActiveTenantId,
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
      addProperty,
      updateProperty,
      addUnit,
      updateUnit,
      addTenant,
      endLease,
      generateBills,
      addInvoiceLineItem,
      removeInvoiceLineItem,
      createCustomInvoice,
      sendInvoiceReminder,
      markExpensePaid,
      recordDeposit,
      addExpense,
      deleteExpense,
      sendNotification,
      sendOverdueAlerts,
      markNotificationRead,
      markAllNotificationsRead,
      addStaff,
      updateStaff,
      changePlan,
      submitTenantPayment,
      verifyPaymentSubmission,
      rejectPaymentSubmission,
      adminAddClient,
      adminUpdateClientPlan,
      adminUpdateClientStatus,
      saveLeaseDocument,
      exportBackupJson,
      touchSync,
      resetDemoData,
    }),
    [
      session,
      hydrated,
      signIn,
      signOut,
      state,
      metrics,
      financialMetrics,
      staffMetrics,
      tenantMetrics,
      adminMetrics,
      activePlan,
      activeTenantsCount,
      unreadNotificationsCount,
      pendingVerificationsCount,
      scope,
      activeStaffId,
      setActiveStaffId,
      activeTenantId,
      setActiveTenantId,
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
      addProperty,
      updateProperty,
      addUnit,
      updateUnit,
      addTenant,
      endLease,
      generateBills,
      addInvoiceLineItem,
      removeInvoiceLineItem,
      createCustomInvoice,
      sendInvoiceReminder,
      markExpensePaid,
      recordDeposit,
      addExpense,
      deleteExpense,
      sendNotification,
      sendOverdueAlerts,
      markNotificationRead,
      markAllNotificationsRead,
      addStaff,
      updateStaff,
      changePlan,
      submitTenantPayment,
      verifyPaymentSubmission,
      rejectPaymentSubmission,
      adminAddClient,
      adminUpdateClientPlan,
      adminUpdateClientStatus,
      saveLeaseDocument,
      exportBackupJson,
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
