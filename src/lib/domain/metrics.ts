import { daysBetween, formatMonthShort } from './format';
import { CURRENT_BILLING_MONTH, CURRENT_YEAR } from './seed';
import type {
  DwellioState,
  InvoiceStatus,
  Property,
  PropertyScope,
  RentInvoice,
  Tenant,
  TenantConcern,
  Transaction,
  Unit,
} from './types';

export interface EnrichedInvoice {
  invoice: RentInvoice;
  status: InvoiceStatus;
  remaining: number;
  property: Property;
  unit: Unit;
  tenant: Tenant;
}

export interface EnrichedTransaction {
  transaction: Transaction;
  property: Property;
  unit: Unit;
  tenant: Tenant;
  invoice?: RentInvoice;
}

export interface EnrichedConcern {
  concern: TenantConcern;
  property: Property;
  unit: Unit;
  tenant?: Tenant;
}

export interface MonthlyRevenuePoint {
  billingMonth: string;
  shortLabel: string;
  expected: number;
  collected: number;
  collectionRate: number;
  isCurrent: boolean;
}

export interface PropertyOccupancySummary {
  property: Property;
  units: Unit[];
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  maintenanceUnits: number;
  rate: number;
  monthlyExpected: number;
  monthlyCollected: number;
  collectionRate: number;
}

export interface DashboardMetrics {
  scope: PropertyScope;
  activeProperty: Property | null;
  propertyCount: number;
  currentBillingMonth: string;
  currentYear: string;

  monthlyExpectedIncome: number;
  monthlyCollectedIncome: number;
  monthlyCollectionRate: number;

  annualExpectedIncome: number;
  annualCollectedIncome: number;
  annualCollectionRate: number;

  monthlySeries: MonthlyRevenuePoint[];

  overduePayments: EnrichedInvoice[];
  pendingPayments: EnrichedInvoice[];
  overdueTotal: number;
  pendingTotal: number;
  overdueCount: number;
  pendingCount: number;
  uncollectedTotal: number;

  upcomingDueDates: EnrichedInvoice[];
  upcomingDueTotal: number;

  occupancy: {
    totalUnits: number;
    occupiedUnits: number;
    vacantUnits: number;
    maintenanceUnits: number;
    rate: number;
    byProperty: PropertyOccupancySummary[];
  };

  allInvoices: EnrichedInvoice[];
  unpaidInvoices: EnrichedInvoice[];
  recentTransactions: EnrichedTransaction[];

  concerns: EnrichedConcern[];
  openConcernsCount: number;
  inProgressConcernsCount: number;
  resolvedConcernsCount: number;
  urgentConcernsCount: number;

  activeTenantsCount: number;
}

export function getActiveTenantForUnit(
  tenants: Tenant[],
  unitId: string
): Tenant | undefined {
  return tenants.find((t) => t.unitId === unitId && t.status === 'active');
}

export interface TenantBillingSummary {
  totalInvoices: number;
  unpaidCount: number;
  overdueCount: number;
  pendingCount: number;
  upcomingCount: number;
  unpaidTotal: number;
  overdueTotal: number;
  dueNowCount: number;
  dueNowTotal: number;
  standing: InvoiceStatus | 'unbilled';
}

export function summarizeTenantBilling(
  invoices: RentInvoice[],
  referenceDate: string,
  currentBillingMonth: string = CURRENT_BILLING_MONTH
): TenantBillingSummary {
  if (invoices.length === 0) {
    return {
      totalInvoices: 0,
      unpaidCount: 0,
      overdueCount: 0,
      pendingCount: 0,
      upcomingCount: 0,
      unpaidTotal: 0,
      overdueTotal: 0,
      dueNowCount: 0,
      dueNowTotal: 0,
      standing: 'unbilled',
    };
  }

  let overdueCount = 0;
  let pendingCount = 0;
  let upcomingCount = 0;
  let unpaidTotal = 0;
  let overdueTotal = 0;
  let dueNowTotal = 0;

  for (const inv of invoices) {
    const remaining = Math.max(0, inv.amountDue - inv.amountPaid);
    if (remaining === 0) continue;
    const status = deriveInvoiceStatus(inv, referenceDate, currentBillingMonth);
    unpaidTotal += remaining;
    if (status === 'overdue') {
      overdueCount++;
      overdueTotal += remaining;
      dueNowTotal += remaining;
    } else if (status === 'pending') {
      pendingCount++;
      dueNowTotal += remaining;
    } else if (status === 'upcoming') {
      upcomingCount++;
    }
  }

  const dueNowCount = overdueCount + pendingCount;
  const unpaidCount = dueNowCount + upcomingCount;
  const standing: InvoiceStatus | 'unbilled' =
    overdueCount > 0
      ? 'overdue'
      : pendingCount > 0
        ? 'pending'
        : upcomingCount > 0
          ? 'upcoming'
          : 'paid';

  return {
    totalInvoices: invoices.length,
    unpaidCount,
    overdueCount,
    pendingCount,
    upcomingCount,
    unpaidTotal,
    overdueTotal,
    dueNowCount,
    dueNowTotal,
    standing,
  };
}

export function deriveInvoiceStatus(
  invoice: RentInvoice,
  referenceDate: string,
  currentBillingMonth: string = CURRENT_BILLING_MONTH
): InvoiceStatus {
  const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
  if (remaining === 0) return 'paid';
  if (invoice.dueDate < referenceDate) return 'overdue';
  if (invoice.billingMonth === currentBillingMonth) return 'pending';
  return 'upcoming';
}

const PRIORITY_RANK = { urgent: 0, normal: 1, low: 2 } as const;
const STATUS_RANK = { open: 0, in_progress: 1, resolved: 2 } as const;

export function selectDashboardMetrics(
  state: DwellioState,
  scope: PropertyScope
): DashboardMetrics {
  const propertyById = new Map(state.properties.map((p) => [p.id, p]));
  const unitById = new Map(state.units.map((u) => [u.id, u]));
  const tenantById = new Map(state.tenants.map((t) => [t.id, t]));
  const invoiceById = new Map(state.invoices.map((i) => [i.id, i]));

  const inScope = (propertyId: string) => scope === 'all' || propertyId === scope;
  const activeProperty = scope === 'all' ? null : propertyById.get(scope) ?? null;

  const scopedProperties = state.properties.filter((p) => inScope(p.id));
  const scopedUnits = state.units.filter((u) => inScope(u.propertyId));
  const scopedInvoices = state.invoices.filter((i) => inScope(i.propertyId));
  const scopedTransactions = state.transactions.filter((t) => inScope(t.propertyId));
  const scopedConcerns = state.concerns.filter((c) => inScope(c.propertyId));

  // Enrich invoices
  const allInvoices: EnrichedInvoice[] = scopedInvoices
    .map((invoice) => {
      const property = propertyById.get(invoice.propertyId)!;
      const unit = unitById.get(invoice.unitId)!;
      const tenant = tenantById.get(invoice.tenantId)!;
      const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
      const status = deriveInvoiceStatus(invoice, state.referenceDate, CURRENT_BILLING_MONTH);
      return { invoice, status, remaining, property, unit, tenant };
    })
    .sort((a, b) => b.invoice.dueDate.localeCompare(a.invoice.dueDate));

  // Monthly series (2026-01 .. 2026-12)
  const monthlySeries: MonthlyRevenuePoint[] = [];
  for (let m = 1; m <= 12; m++) {
    const billingMonth = `${CURRENT_YEAR}-${String(m).padStart(2, '0')}`;
    let expected = 0;
    let collected = 0;
    for (const inv of scopedInvoices) {
      if (inv.billingMonth === billingMonth) {
        expected += inv.amountDue;
        collected += inv.amountPaid;
      }
    }
    monthlySeries.push({
      billingMonth,
      shortLabel: formatMonthShort(billingMonth),
      expected,
      collected,
      collectionRate: expected > 0 ? (collected / expected) * 100 : 0,
      isCurrent: billingMonth === CURRENT_BILLING_MONTH,
    });
  }

  const currentMonthPoint = monthlySeries.find((m) => m.billingMonth === CURRENT_BILLING_MONTH);
  const monthlyExpectedIncome = currentMonthPoint?.expected ?? 0;
  const monthlyCollectedIncome = currentMonthPoint?.collected ?? 0;
  const monthlyCollectionRate =
    monthlyExpectedIncome > 0 ? (monthlyCollectedIncome / monthlyExpectedIncome) * 100 : 0;

  const annualExpectedIncome = monthlySeries.reduce((sum, m) => sum + m.expected, 0);
  const annualCollectedIncome = monthlySeries.reduce((sum, m) => sum + m.collected, 0);
  const annualCollectionRate =
    annualExpectedIncome > 0 ? (annualCollectedIncome / annualExpectedIncome) * 100 : 0;

  // Overdue and Pending queues
  const overduePayments = allInvoices
    .filter((item) => item.status === 'overdue')
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const pendingPayments = allInvoices
    .filter((item) => item.status === 'pending')
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const overdueTotal = overduePayments.reduce((sum, item) => sum + item.remaining, 0);
  const pendingTotal = pendingPayments.reduce((sum, item) => sum + item.remaining, 0);
  const uncollectedTotal = overdueTotal + pendingTotal;

  // Upcoming rent due dates (next 14 days from referenceDate inclusive)
  const upcomingDueDates = allInvoices
    .filter((item) => {
      if (item.remaining <= 0) return false;
      const diff = daysBetween(state.referenceDate, item.invoice.dueDate);
      return diff >= 0 && diff <= 14;
    })
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const upcomingDueTotal = upcomingDueDates.reduce((sum, item) => sum + item.remaining, 0);

  const unpaidInvoices = allInvoices
    .filter((item) => item.remaining > 0)
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  // Occupancy
  const occupiedUnits = scopedUnits.filter((u) => u.status === 'occupied').length;
  const vacantUnits = scopedUnits.filter((u) => u.status === 'vacant').length;
  const maintenanceUnits = scopedUnits.filter((u) => u.status === 'maintenance').length;
  const totalUnits = scopedUnits.length;
  const occupancyRate = totalUnits > 0 ? (occupiedUnits / totalUnits) * 100 : 0;

  const byProperty: PropertyOccupancySummary[] = scopedProperties.map((property) => {
    const units = scopedUnits
      .filter((u) => u.propertyId === property.id)
      .sort((a, b) => a.code.localeCompare(b.code));
    const occ = units.filter((u) => u.status === 'occupied').length;
    const vac = units.filter((u) => u.status === 'vacant').length;
    const maint = units.filter((u) => u.status === 'maintenance').length;
    const monthInvs = scopedInvoices.filter(
      (i) => i.propertyId === property.id && i.billingMonth === CURRENT_BILLING_MONTH
    );
    const mExp = monthInvs.reduce((s, i) => s + i.amountDue, 0);
    const mCol = monthInvs.reduce((s, i) => s + i.amountPaid, 0);

    return {
      property,
      units,
      totalUnits: units.length,
      occupiedUnits: occ,
      vacantUnits: vac,
      maintenanceUnits: maint,
      rate: units.length > 0 ? (occ / units.length) * 100 : 0,
      monthlyExpected: mExp,
      monthlyCollected: mCol,
      collectionRate: mExp > 0 ? (mCol / mExp) * 100 : 0,
    };
  });

  // Recent transactions (newest first)
  const recentTransactions: EnrichedTransaction[] = scopedTransactions
    .map((transaction) => ({
      transaction,
      property: propertyById.get(transaction.propertyId)!,
      unit: unitById.get(transaction.unitId)!,
      tenant: tenantById.get(transaction.tenantId)!,
      invoice: invoiceById.get(transaction.invoiceId),
    }))
    .sort((a, b) => b.transaction.paidAt.localeCompare(a.transaction.paidAt));

  // Tenant concerns (open first -> urgent first -> newest first)
  const concerns: EnrichedConcern[] = scopedConcerns
    .map((concern) => ({
      concern,
      property: propertyById.get(concern.propertyId)!,
      unit: unitById.get(concern.unitId)!,
      tenant: tenantById.get(concern.tenantId),
    }))
    .sort((a, b) => {
      const sDiff = STATUS_RANK[a.concern.status] - STATUS_RANK[b.concern.status];
      if (sDiff !== 0) return sDiff;
      const pDiff = PRIORITY_RANK[a.concern.priority] - PRIORITY_RANK[b.concern.priority];
      if (pDiff !== 0) return pDiff;
      return b.concern.createdAt.localeCompare(a.concern.createdAt);
    });

  const openConcernsCount = concerns.filter((c) => c.concern.status === 'open').length;
  const inProgressConcernsCount = concerns.filter((c) => c.concern.status === 'in_progress').length;
  const resolvedConcernsCount = concerns.filter((c) => c.concern.status === 'resolved').length;
  const urgentConcernsCount = concerns.filter(
    (c) => c.concern.status !== 'resolved' && c.concern.priority === 'urgent'
  ).length;

  const activeTenantsCount = state.tenants.filter(
    (t) => t.status === 'active' && inScope(t.propertyId)
  ).length;

  return {
    scope,
    activeProperty,
    propertyCount: scopedProperties.length,
    currentBillingMonth: CURRENT_BILLING_MONTH,
    currentYear: CURRENT_YEAR,
    monthlyExpectedIncome,
    monthlyCollectedIncome,
    monthlyCollectionRate,
    annualExpectedIncome,
    annualCollectedIncome,
    annualCollectionRate,
    monthlySeries,
    overduePayments,
    pendingPayments,
    overdueTotal,
    pendingTotal,
    overdueCount: overduePayments.length,
    pendingCount: pendingPayments.length,
    uncollectedTotal,
    upcomingDueDates,
    upcomingDueTotal,
    occupancy: {
      totalUnits,
      occupiedUnits,
      vacantUnits,
      maintenanceUnits,
      rate: occupancyRate,
      byProperty,
    },
    allInvoices,
    unpaidInvoices,
    recentTransactions,
    concerns,
    openConcernsCount,
    inProgressConcernsCount,
    resolvedConcernsCount,
    urgentConcernsCount,
    activeTenantsCount,
  };
}
