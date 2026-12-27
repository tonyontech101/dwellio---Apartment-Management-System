import { describe, expect, it } from 'vitest';
import { createSeedState, CURRENT_BILLING_MONTH, REFERENCE_DATE } from './seed';
import {
  deriveInvoiceStatus,
  selectDashboardMetrics,
  summarizeTenantBilling,
} from './metrics';
import { dwellioReducer, parseStoredState } from './reducer';
import type { RentInvoice } from './types';

describe('deriveInvoiceStatus', () => {
  const base: RentInvoice = {
    id: 'inv-test',
    propertyId: 'prop-acacia',
    unitId: 'unit-ac-101',
    tenantId: 'ten-01',
    billingMonth: CURRENT_BILLING_MONTH,
    dueDate: '2026-12-20',
    amountDue: 16500,
    amountPaid: 0,
  };

  it('classifies paid, overdue, pending, and upcoming invoices', () => {
    expect(deriveInvoiceStatus({ ...base, amountPaid: 16500 }, REFERENCE_DATE)).toBe('paid');
    expect(deriveInvoiceStatus({ ...base, dueDate: '2026-12-20', amountPaid: 0 }, REFERENCE_DATE)).toBe('overdue');
    expect(deriveInvoiceStatus({ ...base, dueDate: '2026-12-29', amountPaid: 0 }, REFERENCE_DATE)).toBe('pending');
    expect(
      deriveInvoiceStatus(
        { ...base, billingMonth: '2027-01', dueDate: '2027-01-03', amountPaid: 0 },
        REFERENCE_DATE
      )
    ).toBe('upcoming');
  });
});

describe('selectDashboardMetrics', () => {
  it('reconciles annual totals, monthly series, overdue/pending gaps, and occupancy for all properties', () => {
    const state = createSeedState();
    const metrics = selectDashboardMetrics(state, 'all');

    expect(metrics.monthlySeries).toHaveLength(12);
    const seriesExpectedSum = metrics.monthlySeries.reduce((s, m) => s + m.expected, 0);
    const seriesCollectedSum = metrics.monthlySeries.reduce((s, m) => s + m.collected, 0);
    expect(seriesExpectedSum).toBe(metrics.annualExpectedIncome);
    expect(seriesCollectedSum).toBe(metrics.annualCollectedIncome);

    // Exact active-month uncollected reconciliation
    expect(metrics.overdueTotal + metrics.pendingTotal).toBe(
      metrics.monthlyExpectedIncome - metrics.monthlyCollectedIncome
    );
    expect(metrics.overdueCount).toBe(4);
    expect(metrics.pendingCount).toBe(3);

    // Upcoming 14-day rent due dates (3 Dec pending + 5 Jan upcoming)
    expect(metrics.upcomingDueDates).toHaveLength(8);
    for (let i = 1; i < metrics.upcomingDueDates.length; i++) {
      expect(metrics.upcomingDueDates[i].invoice.dueDate >= metrics.upcomingDueDates[i - 1].invoice.dueDate).toBe(
        true
      );
    }

    // Room occupancy
    expect(metrics.occupancy.totalUnits).toBe(36);
    expect(metrics.occupancy.occupiedUnits).toBe(32);
    expect(metrics.occupancy.vacantUnits).toBe(3);
    expect(metrics.occupancy.maintenanceUnits).toBe(1);
    expect(metrics.occupancy.rate).toBeCloseTo((32 / 36) * 100, 4);
  });

  it('filters all metrics strictly when scoped to a single building', () => {
    const state = createSeedState();
    const acacia = selectDashboardMetrics(state, 'prop-acacia');

    expect(acacia.occupancy.totalUnits).toBe(14);
    expect(acacia.occupancy.occupiedUnits).toBe(13);
    expect(acacia.overdueCount).toBe(2);
    expect(acacia.pendingCount).toBe(1);
    expect(acacia.overdueTotal + acacia.pendingTotal).toBe(
      acacia.monthlyExpectedIncome - acacia.monthlyCollectedIncome
    );
    expect(acacia.recentTransactions.every((t) => t.transaction.propertyId === 'prop-acacia')).toBe(true);
    expect(acacia.concerns.every((c) => c.concern.propertyId === 'prop-acacia')).toBe(true);
  });
});

describe('dwellioReducer', () => {
  it('updates revenue, overdue balance, and transactions atomically on partial and full payments', () => {
    const initial = createSeedState();
    const before = selectDashboardMetrics(initial, 'all');
    const target = before.overduePayments[0];
    const half = Math.floor(target.remaining / 2);

    const afterPartial = dwellioReducer(initial, {
      type: 'RECORD_PAYMENT',
      payload: {
        invoiceId: target.invoice.id,
        amount: half,
        method: 'GCash',
        note: 'Partial GCash transfer',
      },
    });
    const mPartial = selectDashboardMetrics(afterPartial, 'all');
    expect(mPartial.monthlyCollectedIncome).toBe(before.monthlyCollectedIncome + half);
    expect(mPartial.annualCollectedIncome).toBe(before.annualCollectedIncome + half);
    expect(mPartial.overdueTotal).toBe(before.overdueTotal - half);
    expect(afterPartial.transactions.length).toBe(initial.transactions.length + 1);

    const rest = target.remaining - half;
    const afterFull = dwellioReducer(afterPartial, {
      type: 'RECORD_PAYMENT',
      payload: {
        invoiceId: target.invoice.id,
        amount: rest,
        method: 'BDO Transfer',
      },
    });
    const mFull = selectDashboardMetrics(afterFull, 'all');
    expect(mFull.overdueCount).toBe(before.overdueCount - 1);
    expect(mFull.overdueTotal + mFull.pendingTotal).toBe(
      mFull.monthlyExpectedIncome - mFull.monthlyCollectedIncome
    );
  });

  it('ignores invalid payment amounts (<= 0 or > remaining balance)', () => {
    const initial = createSeedState();
    const overdue = selectDashboardMetrics(initial, 'all').overduePayments[0];

    expect(
      dwellioReducer(initial, {
        type: 'RECORD_PAYMENT',
        payload: { invoiceId: overdue.invoice.id, amount: 0, method: 'Cash' },
      })
    ).toBe(initial);

    expect(
      dwellioReducer(initial, {
        type: 'RECORD_PAYMENT',
        payload: { invoiceId: overdue.invoice.id, amount: overdue.remaining + 500, method: 'Cash' },
      })
    ).toBe(initial);
  });

  it('transitions concern status, adds concerns, updates unit status, and recovers from corrupt storage', () => {
    const initial = createSeedState();
    const initialOpen = selectDashboardMetrics(initial, 'all').openConcernsCount;
    const updatedConcern = dwellioReducer(initial, {
      type: 'UPDATE_CONCERN_STATUS',
      payload: { concernId: 'con-01', status: 'resolved', ownerNote: 'Drain cleared' },
    });
    expect(updatedConcern.concerns.find((c) => c.id === 'con-01')?.status).toBe('resolved');
    expect(selectDashboardMetrics(updatedConcern, 'all').openConcernsCount).toBe(initialOpen - 1);

    const withNewConcern = dwellioReducer(updatedConcern, {
      type: 'ADD_CONCERN',
      payload: {
        unitId: 'unit-ac-101',
        title: 'Kitchen faucet aerator dripping',
        description: 'Needs washer replacement.',
        category: 'Plumbing',
        priority: 'normal',
      },
    });
    expect(withNewConcern.concerns).toHaveLength(initial.concerns.length + 1);

    const withUnitMaint = dwellioReducer(withNewConcern, {
      type: 'UPDATE_UNIT_STATUS',
      payload: { unitId: 'unit-ac-304', status: 'maintenance' },
    });
    expect(withUnitMaint.units.find((u) => u.id === 'unit-ac-304')?.status).toBe('maintenance');

    const fallback = parseStoredState('{bad-json');
    expect(fallback.units).toHaveLength(36);
  });
});

describe('summarizeTenantBilling', () => {
  const makeInv = (overrides: Partial<RentInvoice>): RentInvoice => ({
    id: 'inv-1',
    propertyId: 'prop-acacia',
    unitId: 'unit-ac-204',
    tenantId: 'ten-09',
    billingMonth: CURRENT_BILLING_MONTH,
    dueDate: '2026-12-15',
    amountDue: 28000,
    amountPaid: 0,
    ...overrides,
  });

  it('returns unbilled when a tenant has no invoices', () => {
    const summary = summarizeTenantBilling([], REFERENCE_DATE);
    expect(summary.standing).toBe('unbilled');
    expect(summary.unpaidCount).toBe(0);
    expect(summary.unpaidTotal).toBe(0);
  });

  it('aggregates multiple unpaid bills across overdue, pending, and upcoming months', () => {
    const invoices: RentInvoice[] = [
      makeInv({ id: 'inv-oct', billingMonth: '2026-10', dueDate: '2026-10-15', amountPaid: 28000 }),
      makeInv({ id: 'inv-nov', billingMonth: '2026-11', dueDate: '2026-11-15', amountPaid: 0 }),
      makeInv({ id: 'inv-dec', billingMonth: '2026-12', dueDate: '2026-12-15', amountPaid: 14000 }),
      makeInv({ id: 'inv-jan', billingMonth: '2027-01', dueDate: '2027-01-15', amountPaid: 0 }),
    ];
    const summary = summarizeTenantBilling(invoices, REFERENCE_DATE);
    expect(summary.standing).toBe('overdue');
    expect(summary.overdueCount).toBe(2);
    expect(summary.pendingCount).toBe(0);
    expect(summary.upcomingCount).toBe(1);
    expect(summary.unpaidCount).toBe(3);
    expect(summary.overdueTotal).toBe(42000);
    expect(summary.dueNowCount).toBe(2);
    expect(summary.dueNowTotal).toBe(42000);
    expect(summary.unpaidTotal).toBe(70000);
  });

  it('prioritizes pending over upcoming and returns paid when all bills are settled', () => {
    const pendingPlusUpcoming = summarizeTenantBilling(
      [
        makeInv({ id: 'inv-dec', billingMonth: '2026-12', dueDate: '2026-12-28', amountPaid: 0 }),
        makeInv({ id: 'inv-jan', billingMonth: '2027-01', dueDate: '2027-01-28', amountPaid: 0 }),
      ],
      REFERENCE_DATE
    );
    expect(pendingPlusUpcoming.standing).toBe('pending');
    expect(pendingPlusUpcoming.unpaidCount).toBe(2);
    expect(pendingPlusUpcoming.unpaidTotal).toBe(56000);

    const allPaid = summarizeTenantBilling(
      [makeInv({ id: 'inv-dec', amountPaid: 28000 })],
      REFERENCE_DATE
    );
    expect(allPaid.standing).toBe('paid');
    expect(allPaid.unpaidCount).toBe(0);
    expect(allPaid.unpaidTotal).toBe(0);
  });
});
