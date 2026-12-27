import {
  deriveInvoiceStatus,
  type EnrichedConcern,
  type EnrichedInvoice,
  type EnrichedTransaction,
} from './metrics';
import { CURRENT_BILLING_MONTH, CURRENT_YEAR } from './seed';
import type {
  DwellioState,
  NotificationItem,
  PaymentSubmission,
  Property,
  PropertyId,
  PropertyScope,
  RentInvoice,
  StaffMember,
  StaffPermissions,
  Tenant,
  TenantConcern,
  Unit,
} from './types';

export interface ConcernIdentityDisplay {
  reporterLabel: string;
  unitLabel: string;
  isAnonymous: boolean;
}

export interface EnrichedPaymentSubmission {
  submission: PaymentSubmission;
  invoice?: RentInvoice;
  property: Property;
  unit: Unit;
  tenant: Tenant;
  remainingOnInvoice: number;
}

export interface StaffPortalMetrics {
  staff: StaffMember;
  permissions: StaffPermissions;
  assignedProperties: Property[];
  assignedPropertyIds: PropertyId[];
  units: Unit[];
  occupiedUnitsCount: number;
  vacantUnitsCount: number;
  maintenanceUnitsCount: number;
  occupancyRate: number;
  activeTenantsCount: number;

  pendingSubmissions: EnrichedPaymentSubmission[];
  recentReviewedSubmissions: EnrichedPaymentSubmission[];
  allSubmissions: EnrichedPaymentSubmission[];
  overdueInvoices: EnrichedInvoice[];
  unpaidInvoices: EnrichedInvoice[];
  recentTransactions: EnrichedTransaction[];

  concerns: EnrichedConcern[];
  openConcernsCount: number;
  inProgressConcernsCount: number;
  resolvedConcernsCount: number;
  urgentConcernsCount: number;

  notifications: NotificationItem[];
  unreadNotificationsCount: number;
}

export interface TenantPortalMetrics {
  tenant: Tenant;
  property: Property;
  unit: Unit;

  invoices: EnrichedInvoice[];
  unpaidInvoices: EnrichedInvoice[];
  overdueInvoices: EnrichedInvoice[];
  upcomingInvoices: EnrichedInvoice[];
  currentBalanceDue: number;
  totalUnpaidAmount: number;
  nextDueInvoice: EnrichedInvoice | null;
  totalPaidThisYear: number;

  submissions: EnrichedPaymentSubmission[];
  pendingSubmissions: EnrichedPaymentSubmission[];
  pendingSubmissionTotal: number;
  transactions: EnrichedTransaction[];

  concerns: EnrichedConcern[];
  openConcernsCount: number;
  inProgressConcernsCount: number;
  resolvedConcernsCount: number;

  notices: NotificationItem[];
  unreadNoticesCount: number;
}

const PRIORITY_RANK = { urgent: 0, normal: 1, low: 2 } as const;
const STATUS_RANK = { open: 0, in_progress: 1, resolved: 2 } as const;
const SUBMISSION_STATUS_RANK = {
  pending_verification: 0,
  rejected: 1,
  verified: 2,
} as const;

export function maskConcernIdentity(
  concern: TenantConcern,
  tenant?: Tenant,
  unit?: Unit
): ConcernIdentityDisplay {
  if (concern.isAnonymous) {
    return {
      reporterLabel: 'Anonymous Resident',
      unitLabel: 'Unit hidden',
      isAnonymous: true,
    };
  }

  return {
    reporterLabel: tenant?.fullName ?? 'Resident',
    unitLabel: unit ? `Unit ${unit.code}` : concern.unitId,
    isAnonymous: false,
  };
}

export function enrichPaymentSubmissions(
  state: DwellioState,
  scope: PropertyScope = 'all'
): EnrichedPaymentSubmission[] {
  const propertyById = new Map(state.properties.map((p) => [p.id, p]));
  const unitById = new Map(state.units.map((u) => [u.id, u]));
  const tenantById = new Map(state.tenants.map((t) => [t.id, t]));
  const invoiceById = new Map(state.invoices.map((i) => [i.id, i]));

  const items: EnrichedPaymentSubmission[] = [];
  for (const submission of state.paymentSubmissions) {
    if (scope !== 'all' && submission.propertyId !== scope) continue;
    const property = propertyById.get(submission.propertyId);
    const unit = unitById.get(submission.unitId);
    const tenant = tenantById.get(submission.tenantId);
    if (!property || !unit || !tenant) continue;
    const invoice = invoiceById.get(submission.invoiceId);
    const remainingOnInvoice = invoice
      ? Math.max(0, invoice.amountDue - invoice.amountPaid)
      : 0;
    items.push({
      submission,
      invoice,
      property,
      unit,
      tenant,
      remainingOnInvoice,
    });
  }

  return items.sort((a, b) => {
    const rankDiff =
      SUBMISSION_STATUS_RANK[a.submission.status] -
      SUBMISSION_STATUS_RANK[b.submission.status];
    if (rankDiff !== 0) return rankDiff;
    return b.submission.submittedAt.localeCompare(a.submission.submittedAt);
  });
}

export function selectStaffMetrics(
  state: DwellioState,
  staffId: string
): StaffPortalMetrics | null {
  const staff = state.staff.find((s) => s.id === staffId);
  if (!staff) return null;

  const assignedSet = new Set(staff.assignedPropertyIds);
  const propertyById = new Map(state.properties.map((p) => [p.id, p]));
  const unitById = new Map(state.units.map((u) => [u.id, u]));
  const tenantById = new Map(state.tenants.map((t) => [t.id, t]));
  const invoiceById = new Map(state.invoices.map((i) => [i.id, i]));

  const assignedProperties = state.properties.filter((p) =>
    assignedSet.has(p.id)
  );
  const units = state.units.filter((u) => assignedSet.has(u.propertyId));
  const occupiedUnitsCount = units.filter((u) => u.status === 'occupied').length;
  const vacantUnitsCount = units.filter((u) => u.status === 'vacant').length;
  const maintenanceUnitsCount = units.filter(
    (u) => u.status === 'maintenance'
  ).length;
  const occupancyRate =
    units.length > 0 ? (occupiedUnitsCount / units.length) * 100 : 0;

  const activeTenantsCount = state.tenants.filter(
    (t) => t.status === 'active' && assignedSet.has(t.propertyId)
  ).length;

  const allSubmissions = enrichPaymentSubmissions(state, 'all').filter((s) =>
    assignedSet.has(s.submission.propertyId)
  );
  const pendingSubmissions = allSubmissions.filter(
    (s) => s.submission.status === 'pending_verification'
  );
  const recentReviewedSubmissions = allSubmissions
    .filter((s) => s.submission.status !== 'pending_verification')
    .sort((a, b) =>
      (b.submission.reviewedAt ?? b.submission.submittedAt).localeCompare(
        a.submission.reviewedAt ?? a.submission.submittedAt
      )
    );

  const enrichedInvoices: EnrichedInvoice[] = state.invoices
    .filter((inv) => assignedSet.has(inv.propertyId))
    .map((invoice) => {
      const property = propertyById.get(invoice.propertyId)!;
      const unit = unitById.get(invoice.unitId)!;
      const tenant = tenantById.get(invoice.tenantId)!;
      const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
      const status = deriveInvoiceStatus(
        invoice,
        state.referenceDate,
        CURRENT_BILLING_MONTH
      );
      return { invoice, status, remaining, property, unit, tenant };
    });

  const overdueInvoices = enrichedInvoices
    .filter((i) => i.status === 'overdue')
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const unpaidInvoices = enrichedInvoices
    .filter((i) => i.remaining > 0)
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const recentTransactions: EnrichedTransaction[] = state.transactions
    .filter((t) => assignedSet.has(t.propertyId))
    .map((transaction) => ({
      transaction,
      property: propertyById.get(transaction.propertyId)!,
      unit: unitById.get(transaction.unitId)!,
      tenant: tenantById.get(transaction.tenantId)!,
      invoice: invoiceById.get(transaction.invoiceId),
    }))
    .sort((a, b) => b.transaction.paidAt.localeCompare(a.transaction.paidAt));

  const concerns: EnrichedConcern[] = state.concerns
    .filter((c) => assignedSet.has(c.propertyId))
    .map((concern) => ({
      concern,
      property: propertyById.get(concern.propertyId)!,
      unit: unitById.get(concern.unitId)!,
      tenant: tenantById.get(concern.tenantId),
    }))
    .sort((a, b) => {
      const sDiff =
        STATUS_RANK[a.concern.status] - STATUS_RANK[b.concern.status];
      if (sDiff !== 0) return sDiff;
      const pDiff =
        PRIORITY_RANK[a.concern.priority] - PRIORITY_RANK[b.concern.priority];
      if (pDiff !== 0) return pDiff;
      return b.concern.createdAt.localeCompare(a.concern.createdAt);
    });

  const openConcernsCount = concerns.filter(
    (c) => c.concern.status === 'open'
  ).length;
  const inProgressConcernsCount = concerns.filter(
    (c) => c.concern.status === 'in_progress'
  ).length;
  const resolvedConcernsCount = concerns.filter(
    (c) => c.concern.status === 'resolved'
  ).length;
  const urgentConcernsCount = concerns.filter(
    (c) => c.concern.status !== 'resolved' && c.concern.priority === 'urgent'
  ).length;

  const notifications = state.notifications
    .filter((n) => n.propertyId === 'all' || assignedSet.has(n.propertyId))
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return {
    staff,
    permissions: staff.permissions,
    assignedProperties,
    assignedPropertyIds: [...staff.assignedPropertyIds],
    units,
    occupiedUnitsCount,
    vacantUnitsCount,
    maintenanceUnitsCount,
    occupancyRate,
    activeTenantsCount,
    pendingSubmissions,
    recentReviewedSubmissions,
    allSubmissions,
    overdueInvoices,
    unpaidInvoices,
    recentTransactions,
    concerns,
    openConcernsCount,
    inProgressConcernsCount,
    resolvedConcernsCount,
    urgentConcernsCount,
    notifications,
    unreadNotificationsCount,
  };
}

function isNoticeVisibleToTenant(
  notice: NotificationItem,
  tenant: Tenant,
  unit: Unit,
  otherTenantNamesLower: string[]
): boolean {
  if (notice.propertyId !== 'all' && notice.propertyId !== tenant.propertyId) {
    return false;
  }

  const recipientLower = notice.recipientLabel.toLowerCase();

  // Internal owner/staff notifications must never leak into Tenant Portal
  if (recipientLower.includes('owner') || recipientLower.includes('staff')) {
    return false;
  }

  const selfNameLower = tenant.fullName.toLowerCase();
  const selfUnitToken = `unit ${unit.code.toLowerCase()}`;
  const mentionsSelf =
    recipientLower.includes(selfNameLower) ||
    (notice.propertyId === tenant.propertyId &&
      recipientLower.includes(selfUnitToken));

  if (mentionsSelf) return true;

  // Individual payment confirmations & overdue alerts belong exclusively to the addressed tenant
  if (
    notice.type === 'payment_confirmation' ||
    notice.type === 'overdue_alert'
  ) {
    return false;
  }

  // Never show a notice explicitly addressed to a different tenant
  if (otherTenantNamesLower.some((name) => recipientLower.includes(name))) {
    return false;
  }

  return true;
}

export function selectTenantMetrics(
  state: DwellioState,
  tenantId: string
): TenantPortalMetrics | null {
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) return null;

  const property = state.properties.find((p) => p.id === tenant.propertyId);
  const unit = state.units.find((u) => u.id === tenant.unitId);
  if (!property || !unit) return null;

  const invoiceById = new Map(state.invoices.map((i) => [i.id, i]));

  const invoices: EnrichedInvoice[] = state.invoices
    .filter((i) => i.tenantId === tenant.id)
    .map((invoice) => ({
      invoice,
      status: deriveInvoiceStatus(
        invoice,
        state.referenceDate,
        CURRENT_BILLING_MONTH
      ),
      remaining: Math.max(0, invoice.amountDue - invoice.amountPaid),
      property,
      unit,
      tenant,
    }))
    .sort((a, b) => b.invoice.dueDate.localeCompare(a.invoice.dueDate));

  const unpaidInvoices = invoices
    .filter((i) => i.remaining > 0)
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const overdueInvoices = unpaidInvoices.filter((i) => i.status === 'overdue');
  const upcomingInvoices = unpaidInvoices.filter(
    (i) => i.status === 'pending' || i.status === 'upcoming'
  );

  const currentBalanceDue = unpaidInvoices
    .filter((i) => i.status === 'overdue' || i.status === 'pending')
    .reduce((sum, i) => sum + i.remaining, 0);

  const totalUnpaidAmount = unpaidInvoices.reduce(
    (sum, i) => sum + i.remaining,
    0
  );

  const nextDueInvoice = unpaidInvoices[0] ?? null;

  const transactions: EnrichedTransaction[] = state.transactions
    .filter((t) => t.tenantId === tenant.id)
    .map((transaction) => ({
      transaction,
      property,
      unit,
      tenant,
      invoice: invoiceById.get(transaction.invoiceId),
    }))
    .sort((a, b) => b.transaction.paidAt.localeCompare(a.transaction.paidAt));

  const totalPaidThisYear = transactions
    .filter((t) => t.transaction.paidAt.startsWith(CURRENT_YEAR))
    .reduce((sum, t) => sum + t.transaction.amount, 0);

  const submissions: EnrichedPaymentSubmission[] = state.paymentSubmissions
    .filter((s) => s.tenantId === tenant.id)
    .map((submission) => {
      const invoice = invoiceById.get(submission.invoiceId);
      return {
        submission,
        invoice,
        property,
        unit,
        tenant,
        remainingOnInvoice: invoice
          ? Math.max(0, invoice.amountDue - invoice.amountPaid)
          : 0,
      };
    })
    .sort((a, b) =>
      b.submission.submittedAt.localeCompare(a.submission.submittedAt)
    );

  const pendingSubmissions = submissions.filter(
    (s) => s.submission.status === 'pending_verification'
  );
  const pendingSubmissionTotal = pendingSubmissions.reduce(
    (sum, s) => sum + s.submission.amount,
    0
  );

  const concerns: EnrichedConcern[] = state.concerns
    .filter((c) => c.tenantId === tenant.id)
    .map((concern) => ({
      concern,
      property,
      unit,
      tenant,
    }))
    .sort((a, b) => {
      const sDiff =
        STATUS_RANK[a.concern.status] - STATUS_RANK[b.concern.status];
      if (sDiff !== 0) return sDiff;
      return b.concern.createdAt.localeCompare(a.concern.createdAt);
    });

  const openConcernsCount = concerns.filter(
    (c) => c.concern.status === 'open'
  ).length;
  const inProgressConcernsCount = concerns.filter(
    (c) => c.concern.status === 'in_progress'
  ).length;
  const resolvedConcernsCount = concerns.filter(
    (c) => c.concern.status === 'resolved'
  ).length;

  const otherTenantNamesLower = state.tenants
    .filter((t) => t.id !== tenant.id)
    .map((t) => t.fullName.toLowerCase());

  const notices = state.notifications
    .filter((n) => isNoticeVisibleToTenant(n, tenant, unit, otherTenantNamesLower))
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadNoticesCount = notices.filter((n) => !n.read).length;

  return {
    tenant,
    property,
    unit,
    invoices,
    unpaidInvoices,
    overdueInvoices,
    upcomingInvoices,
    currentBalanceDue,
    totalUnpaidAmount,
    nextDueInvoice,
    totalPaidThisYear,
    submissions,
    pendingSubmissions,
    pendingSubmissionTotal,
    transactions,
    concerns,
    openConcernsCount,
    inProgressConcernsCount,
    resolvedConcernsCount,
    notices,
    unreadNoticesCount,
  };
}
