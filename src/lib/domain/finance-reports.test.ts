import { describe, expect, it } from 'vitest';
import { selectMonthlyStatement } from './monthly-statement';
import { createSeedState } from './seed';
import { parseTransfers, reconcileTransfers } from './transfer-reconciliation';

describe('monthly statement', () => {
  it('separates receipt dates, period receivables and security deposit balances', () => {
    const state = createSeedState();
    const invoice = state.invoices.find((item) => item.billingMonth === '2026-12')!;
    const testState = {
      ...state,
      invoices: [{ ...invoice, amountDue: 15_000, amountPaid: 11_000 }],
      transactions: [
        { ...state.transactions[0], invoiceId: invoice.id, propertyId: invoice.propertyId, amount: 2_000, paidAt: '2026-11-30T17:00:00Z' },
        { ...state.transactions[0], invoiceId: invoice.id, propertyId: invoice.propertyId, amount: 9_000, paidAt: '2026-12-31T17:00:00Z' },
      ],
      expenses: [{
        ...state.expenses[0], propertyId: invoice.propertyId, amount: 500, paymentStatus: 'paid' as const, paidOn: '2026-12-05',
      }],
      depositEntries: [
        { id: 'opening', tenantId: invoice.tenantId, kind: 'receipt' as const, amount: 5000, date: '2026-11-20', reference: '', note: '' },
        { id: 'refund', tenantId: invoice.tenantId, kind: 'refund' as const, amount: 750.25, date: '2026-12-05', reference: '', note: '' },
      ],
    };
    const report = selectMonthlyStatement(testState, '2026-12', invoice.propertyId);
    expect(report).toMatchObject({ billed: 15_000, collected: 2_000, outstanding: 13_000, paidExpenses: 500, netIncome: 1500 });
    expect(report.deposits).toMatchObject({ opening: 5000, refunded: 750.25, closing: 4249.75 });
  });
});

describe('transfer reconciliation', () => {
  it('flags duplicate, partial, ambiguous, unmatched, and conflicting transfers without changing invoices', () => {
    const state = createSeedState();
    const invoice = state.invoices.find((item) => item.amountDue - item.amountPaid > 100)!;
    const payment = state.transactions[0];
    const csv = [
      'reference,amount,invoice',
      'NEW-01,100,' + invoice.id,
      'NEW-02,"1,050.50",',
      'NEW-03,100,',
      'new-03,200,',
      payment.referenceNo + ',' + (payment.amount + 1) + ',',
      'INVALID,-10,',
    ].join('\n');
    const parsed = parseTransfers(csv);
    expect(parsed.errors).toHaveLength(1);
    expect(parsed.rows[1]?.amount).toBe(1050.50);
    expect(reconcileTransfers(state, parsed.rows).map((row) => row.status)).toEqual([
      'Partial payment', 'Unmatched', 'Duplicate reference', 'Duplicate reference', 'Reference conflict',
    ]);
    const duplicatedInvoice = { ...invoice, invoiceNumber: 'DUPLICATED-INVOICE' };
    const ambiguous = reconcileTransfers({ ...state, invoices: [duplicatedInvoice, { ...duplicatedInvoice, id: 'other' }] },
      parseTransfers('reference,amount,invoice\nONE,100,DUPLICATED-INVOICE').rows);
    expect(ambiguous[0]?.status).toBe('Ambiguous invoice');
  });
});
