import { describe, expect, it } from 'vitest';
import { getInvoiceLineItems, getInvoiceNumber, sumLineItems } from './invoices';
import { selectDashboardMetrics } from './metrics';
import { dwellioReducer } from './reducer';
import { createSeedState } from './seed';
import type { DwellioAction, RentInvoice } from './types';

describe('invoice line item helpers', () => {
  const legacyInvoice: RentInvoice = {
    id: 'inv-2026-12-unit-ac-204',
    propertyId: 'prop-acacia',
    unitId: 'unit-ac-204',
    tenantId: 'ten-09',
    billingMonth: '2026-12',
    dueDate: '2026-12-15',
    amountDue: 28000,
    amountPaid: 14000,
  };

  it('synthesizes a single Monthly Rent line item when lineItems is omitted', () => {
    const items = getInvoiceLineItems(legacyInvoice);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: 'rent',
      label: 'Monthly Rent',
      amount: 28000,
    });
    expect(sumLineItems(items)).toBe(28000);
  });

  it('formats a deterministic invoice number when invoiceNumber is omitted', () => {
    expect(getInvoiceNumber(legacyInvoice, '204')).toBe('INV-202612-204');
    expect(
      getInvoiceNumber(
        { ...legacyInvoice, invoiceNumber: 'INV-202612-204-C1' } as RentInvoice,
        '204'
      )
    ).toBe('INV-202612-204-C1');
  });
});

describe('invoice reducer actions', () => {
  it('adds itemized utility and late fee charges, recalculating amountDue and keeping metrics reconciled', () => {
    const initial = createSeedState();
    const target = initial.invoices.find(
      (inv) => inv.id === 'inv-2026-12-unit-ac-204'
    )!;
    const beforeMetrics = selectDashboardMetrics(initial, 'all');

    const withElec = dwellioReducer(initial, {
      type: 'ADD_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: target.id,
        type: 'electricity',
        label: 'Meralco Sub-meter',
        amount: 2450,
        detail: '196 kWh @ ₱12.50',
      },
    } as DwellioAction);

    const updatedAfterElec = withElec.invoices.find((i) => i.id === target.id)!;
    const elecItems = getInvoiceLineItems(updatedAfterElec);
    expect(elecItems).toHaveLength(2);
    expect(updatedAfterElec.amountDue).toBe(target.amountDue + 2450);
    expect(sumLineItems(elecItems)).toBe(updatedAfterElec.amountDue);

    const withLateFee = dwellioReducer(withElec, {
      type: 'ADD_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: target.id,
        type: 'late_fee',
        label: 'Late Payment Penalty',
        amount: 500,
      },
    } as DwellioAction);

    const afterMetrics = selectDashboardMetrics(withLateFee, 'all');
    expect(afterMetrics.monthlyExpectedIncome).toBe(
      beforeMetrics.monthlyExpectedIncome + 2950
    );
    expect(afterMetrics.overdueTotal).toBe(beforeMetrics.overdueTotal + 2950);
    expect(afterMetrics.overdueTotal + afterMetrics.pendingTotal).toBe(
      afterMetrics.monthlyExpectedIncome - afterMetrics.monthlyCollectedIncome
    );
    expect(withLateFee.activityLogs[0]?.category).toBe('Billing');
  });

  it('supports negative credit adjustments and rejects reductions below amountPaid', () => {
    const initial = createSeedState();
    // inv-2026-12-unit-ac-204 has amountDue 28000, amountPaid 14000 (remaining 14000)
    const targetId = 'inv-2026-12-unit-ac-204';

    const withCredit = dwellioReducer(initial, {
      type: 'ADD_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: targetId,
        type: 'adjustment',
        label: 'Maintenance inconvenience credit',
        amount: -2000,
      },
    } as DwellioAction);

    expect(withCredit.invoices.find((i) => i.id === targetId)?.amountDue).toBe(26000);

    // Reject a credit that would make amountDue < amountPaid (14000)
    const rejected = dwellioReducer(withCredit, {
      type: 'ADD_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: targetId,
        type: 'adjustment',
        label: 'Excessive credit',
        amount: -15000,
      },
    } as DwellioAction);
    expect(rejected).toBe(withCredit);

    // Reject negative amount on non-adjustment charge types
    const rejectedNegativeUtility = dwellioReducer(withCredit, {
      type: 'ADD_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: targetId,
        type: 'water',
        label: 'Water',
        amount: -300,
      },
    } as DwellioAction);
    expect(rejectedNegativeUtility).toBe(withCredit);
  });

  it('removes a line item safely while blocking removal of the last item or dropping below amountPaid', () => {
    const initial = createSeedState();
    const targetId = 'inv-2026-12-unit-ac-204';

    const withWater = dwellioReducer(initial, {
      type: 'ADD_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: targetId,
        type: 'water',
        label: 'Water Sub-meter',
        amount: 650,
      },
    } as DwellioAction);

    const inv = withWater.invoices.find((i) => i.id === targetId)!;
    const items = getInvoiceLineItems(inv);
    const rentItem = items[0]!;
    const waterItem = items[1]!;

    // Removing the rent line item would leave 650 < amountPaid (14000) -> blocked
    const blocked = dwellioReducer(withWater, {
      type: 'REMOVE_INVOICE_LINE_ITEM',
      payload: { invoiceId: targetId, lineItemId: rentItem.id },
    } as DwellioAction);
    expect(blocked).toBe(withWater);

    // Removing water returns amountDue to 28000
    const removedWater = dwellioReducer(withWater, {
      type: 'REMOVE_INVOICE_LINE_ITEM',
      payload: { invoiceId: targetId, lineItemId: waterItem.id },
    } as DwellioAction);
    const invAfter = removedWater.invoices.find((i) => i.id === targetId)!;
    expect(invAfter.amountDue).toBe(28000);
    expect(getInvoiceLineItems(invAfter)).toHaveLength(1);

    // Removing the last remaining item is blocked
    const blockedLast = dwellioReducer(removedWater, {
      type: 'REMOVE_INVOICE_LINE_ITEM',
      payload: {
        invoiceId: targetId,
        lineItemId: getInvoiceLineItems(invAfter)[0]!.id,
      },
    } as DwellioAction);
    expect(blockedLast).toBe(removedWater);
  });

  it('creates a standalone custom itemized invoice for an active tenant', () => {
    const initial = createSeedState();
    const tenant = initial.tenants.find((t) => t.id === 'ten-01')!;

    const next = dwellioReducer(initial, {
      type: 'CREATE_CUSTOM_INVOICE',
      payload: {
        tenantId: tenant.id,
        billingMonth: '2026-12',
        dueDate: '2026-12-30',
        lineItems: [
          { type: 'electricity', label: 'December Electricity', amount: 3200, detail: '256 kWh' },
          { type: 'water', label: 'December Water', amount: 480, detail: '12 cu.m' },
        ],
      },
    } as DwellioAction);

    expect(next.invoices).toHaveLength(initial.invoices.length + 1);
    const created = next.invoices[next.invoices.length - 1]!;
    expect(created.tenantId).toBe(tenant.id);
    expect(created.propertyId).toBe(tenant.propertyId);
    expect(created.unitId).toBe(tenant.unitId);
    expect(created.amountDue).toBe(3680);
    expect(created.amountPaid).toBe(0);
    expect(getInvoiceLineItems(created)).toHaveLength(2);
    expect(next.activityLogs[0]?.category).toBe('Billing');
  });

  it('sends a targeted invoice payment reminder only when balance remains', () => {
    const initial = createSeedState();
    const overdueId = 'inv-2026-12-unit-ac-204';
    const paidInv = initial.invoices.find((i) => i.amountDue === i.amountPaid)!;

    // Ignored for already-paid invoice
    const ignored = dwellioReducer(initial, {
      type: 'SEND_INVOICE_REMINDER',
      payload: { invoiceId: paidInv.id, channel: 'Email' },
    } as DwellioAction);
    expect(ignored).toBe(initial);

    // Dispatches targeted overdue alert for unpaid overdue invoice
    const reminded = dwellioReducer(initial, {
      type: 'SEND_INVOICE_REMINDER',
      payload: { invoiceId: overdueId, channel: 'SMS' },
    } as DwellioAction);

    expect(reminded.notifications).toHaveLength(initial.notifications.length + 1);
    const notice = reminded.notifications[0]!;
    expect(notice.type).toBe('overdue_alert');
    expect(notice.channel).toBe('SMS');
    expect(notice.message).toContain('₱14,000');
    expect(notice.message).toContain('INV-202612-204');
    expect(reminded.activityLogs[0]?.category).toBe('Notification');
  });
});
