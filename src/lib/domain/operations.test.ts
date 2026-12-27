import { describe, expect, it } from 'vitest';
import { createSeedState } from './seed';
import {
  previewMonthlyBills,
  selectFinancialMetrics,
} from './financial-metrics';
import { dwellioReducer, parseStoredState } from './reducer';
import { ROLE_DEFAULT_PERMISSIONS, SUBSCRIPTION_PLANS } from './plans';

describe('financial metrics & net profit reconciliation', () => {
  it('reconciles Revenue - Expenses = Net Profit for monthly and annual periods across all properties', () => {
    const state = createSeedState();
    const fin = selectFinancialMetrics(state, 'all');

    expect(fin.monthlySeries).toHaveLength(12);
    expect(fin.monthlyNetProfit).toBe(fin.monthlyRevenue - fin.monthlyExpenses);
    expect(fin.annualNetProfit).toBe(fin.annualRevenue - fin.annualExpenses);
    expect(fin.monthlyExpenses).toBeGreaterThan(0);
    expect(fin.annualExpenses).toBeGreaterThan(fin.monthlyExpenses);

    const sumRev = fin.monthlySeries.reduce((s, m) => s + m.revenue, 0);
    const sumExp = fin.monthlySeries.reduce((s, m) => s + m.expenses, 0);
    const sumProfit = fin.monthlySeries.reduce((s, m) => s + m.netProfit, 0);
    expect(sumRev).toBe(fin.annualRevenue);
    expect(sumExp).toBe(fin.annualExpenses);
    expect(sumProfit).toBe(fin.annualNetProfit);

    const catSumDec = fin.monthlyExpensesByCategory.reduce((s, c) => s + c.amount, 0);
    const catSumYear = fin.annualExpensesByCategory.reduce((s, c) => s + c.amount, 0);
    expect(catSumDec).toBe(fin.monthlyExpenses);
    expect(catSumYear).toBe(fin.annualExpenses);
  });

  it('scopes expenses and net profit cleanly to a single building', () => {
    const state = createSeedState();
    const acacia = selectFinancialMetrics(state, 'prop-acacia');
    expect(acacia.monthlyNetProfit).toBe(acacia.monthlyRevenue - acacia.monthlyExpenses);
    expect(acacia.annualNetProfit).toBe(acacia.annualRevenue - acacia.annualExpenses);
    expect(acacia.expenses.every((e) => e.propertyId === 'prop-acacia')).toBe(true);
  });

  it('updates net profit and activity log immediately on ADD_EXPENSE and DELETE_EXPENSE', () => {
    const initial = createSeedState();
    const before = selectFinancialMetrics(initial, 'all');

    const added = dwellioReducer(initial, {
      type: 'ADD_EXPENSE',
      payload: {
        propertyId: 'prop-acacia',
        category: 'Maintenance',
        title: 'Lobby CCTV NVR replacement',
        amount: 12500,
        date: '2026-12-27',
        vendor: 'Makati Tech Solutions',
      },
    });
    const afterAdd = selectFinancialMetrics(added, 'all');
    expect(afterAdd.monthlyExpenses).toBe(before.monthlyExpenses + 12500);
    expect(afterAdd.monthlyNetProfit).toBe(before.monthlyNetProfit - 12500);
    expect(added.activityLogs[0].category).toBe('Expense');

    const createdId = added.expenses[0].id;
    const deleted = dwellioReducer(added, {
      type: 'DELETE_EXPENSE',
      payload: { expenseId: createdId },
    });
    expect(selectFinancialMetrics(deleted, 'all').monthlyExpenses).toBe(
      before.monthlyExpenses
    );
  });
});

describe('idempotent monthly bill generation', () => {
  it('generates only missing bills for occupied active tenants and creates zero duplicates on re-run', () => {
    const initial = createSeedState();
    // 2027-01 already has 5 upcoming seeded bills out of 32 occupied units -> 27 missing
    const preview = previewMonthlyBills(initial, '2027-01', 'all');
    expect(preview.toCreateCount).toBe(27);
    expect(preview.existingCount).toBe(5);

    const afterGen = dwellioReducer(initial, {
      type: 'GENERATE_BILLS',
      payload: { billingMonth: '2027-01', scope: 'all' },
    });
    expect(afterGen.invoices.length).toBe(initial.invoices.length + 27);
    expect(afterGen.activityLogs[0].category).toBe('Billing');

    // Second run must be a pure no-op
    const previewSecond = previewMonthlyBills(afterGen, '2027-01', 'all');
    expect(previewSecond.toCreateCount).toBe(0);
    const afterSecond = dwellioReducer(afterGen, {
      type: 'GENERATE_BILLS',
      payload: { billingMonth: '2027-01', scope: 'all' },
    });
    expect(afterSecond).toBe(afterGen);
  });
});

describe('property, unit, tenant CRUD, lease end & subscription guards', () => {
  it('supports adding properties, adding/updating units, tenant move-in, and lease move-out', () => {
    let state = createSeedState();
    state = dwellioReducer(state, {
      type: 'ADD_PROPERTY',
      payload: {
        name: 'BGC Veranda Suites',
        shortName: 'Veranda',
        address: '10th Ave., Bonifacio Global City',
        city: 'Taguig',
        floors: 2,
      },
    });
    expect(state.properties).toHaveLength(4);
    const newProp = state.properties[state.properties.length - 1];

    state = dwellioReducer(state, {
      type: 'ADD_UNIT',
      payload: {
        propertyId: newProp.id,
        code: '101',
        floor: 1,
        type: '1BR',
        monthlyRent: 26000,
      },
    });
    expect(state.units).toHaveLength(37);
    const newUnit = state.units[state.units.length - 1];
    expect(newUnit.status).toBe('vacant');

    state = dwellioReducer(state, {
      type: 'ADD_TENANT',
      payload: {
        unitId: newUnit.id,
        fullName: 'Kristine Mendoza',
        phone: '+63 917 801 4455',
        email: 'kristine.mendoza@mail.ph',
        leaseStart: '2026-12-27',
        leaseEnd: '2027-12-26',
        rentDueDay: 27,
        depositAmount: 52000,
        agreementNotes: '2 months deposit + 1 month advance',
      },
    });
    expect(state.units.find((u) => u.id === newUnit.id)?.status).toBe('occupied');
    const addedTenant = state.tenants.find((t) => t.fullName === 'Kristine Mendoza')!;
    expect(addedTenant.status).toBe('active');

    state = dwellioReducer(state, {
      type: 'END_LEASE',
      payload: { tenantId: addedTenant.id },
    });
    expect(state.tenants.find((t) => t.id === addedTenant.id)?.status).toBe('past');
    expect(state.units.find((u) => u.id === newUnit.id)?.status).toBe('vacant');
  });

  it('enforces SaaS subscription tenant capacity on downgrade and tenant creation', () => {
    const state = createSeedState();
    expect(SUBSCRIPTION_PLANS.map((p) => p.monthlyPrice)).toEqual([0, 299, 699, 1499]);
    expect(state.subscription.planId).toBe('business');

    // 32 active tenants > Professional (30) -> blocked
    const blockedDowngrade = dwellioReducer(state, {
      type: 'CHANGE_PLAN',
      payload: { planId: 'professional' },
    });
    expect(blockedDowngrade).toBe(state);

    // Move out 2 tenants -> 30 active -> downgrade to Professional (30) succeeds
    let trimmed = dwellioReducer(state, {
      type: 'END_LEASE',
      payload: { tenantId: state.tenants[0].id },
    });
    trimmed = dwellioReducer(trimmed, {
      type: 'END_LEASE',
      payload: { tenantId: state.tenants[1].id },
    });
    const downgraded = dwellioReducer(trimmed, {
      type: 'CHANGE_PLAN',
      payload: { planId: 'professional' },
    });
    expect(downgraded.subscription.planId).toBe('professional');

    // Now at 30/30 limit -> adding a new tenant to a vacant unit is blocked
    const vacant = downgraded.units.find((u) => u.status === 'vacant')!;
    const blockedAdd = dwellioReducer(downgraded, {
      type: 'ADD_TENANT',
      payload: {
        unitId: vacant.id,
        fullName: 'Over Limit Tenant',
        phone: '+63 917 000 0000',
        email: 'over@mail.ph',
        leaseStart: '2026-12-27',
        leaseEnd: '2027-12-26',
        rentDueDay: 15,
        depositAmount: 30000,
      },
    });
    expect(blockedAdd).toBe(downgraded);
  });
});

describe('notifications, staff, and storage fallback', () => {
  it('auto-creates payment confirmation notification, dispatches overdue alerts, manages staff, and recovers corrupt v2 storage', () => {
    const initial = createSeedState();
    const overdueInv = initial.invoices.find(
      (i) => i.billingMonth === '2026-12' && i.amountPaid < i.amountDue && i.dueDate < initial.referenceDate
    )!;

    const afterPay = dwellioReducer(initial, {
      type: 'RECORD_PAYMENT',
      payload: {
        invoiceId: overdueInv.id,
        amount: overdueInv.amountDue - overdueInv.amountPaid,
        method: 'GCash',
      },
    });
    expect(afterPay.notifications.length).toBe(initial.notifications.length + 1);
    expect(afterPay.notifications[0].type).toBe('payment_confirmation');
    expect(afterPay.activityLogs[0].category).toBe('Payment');

    const afterAlerts = dwellioReducer(afterPay, {
      type: 'SEND_OVERDUE_ALERTS',
      payload: { scope: 'all' },
    });
    // 3 overdue remain after settling 1 of 4
    expect(afterAlerts.notifications.length).toBe(afterPay.notifications.length + 3);

    const afterStaff = dwellioReducer(afterAlerts, {
      type: 'ADD_STAFF',
      payload: {
        fullName: 'Dennis Navarro',
        role: 'Caretaker',
        email: 'dennis.navarro@dwellio.ph',
        phone: '+63 917 555 0199',
        assignedPropertyIds: ['prop-mabini'],
        permissions: ROLE_DEFAULT_PERMISSIONS['Caretaker'],
      },
    });
    expect(afterStaff.staff.length).toBe(initial.staff.length + 1);
    expect(afterStaff.activityLogs[0].category).toBe('Staff');

    // Old v1 shape without Milestone 2 collections falls back safely to v2 seed
    const fallback = parseStoredState(
      JSON.stringify({ referenceDate: '2026-12-27', properties: [initial.properties[0]], units: [initial.units[0]], tenants: [], invoices: [], transactions: [], concerns: [] })
    );
    expect(fallback.expenses.length).toBeGreaterThan(0);
    expect(fallback.subscription.planId).toBe('business');
  });
});
