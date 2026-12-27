import { describe, expect, it } from 'vitest';
import { summarizeDeposits } from './deposits';
import { selectFinancialMetrics } from './financial-metrics';
import { dwellioReducer, parseStoredState } from './reducer';
import { createSeedState } from './seed';
import type { DepositEntry } from './types';

describe('deposit ledger', () => {
  it('tracks the money held separately from rent and rejects an overdraft', () => {
    const initial = createSeedState();
    const receipt = {
      tenantId: initial.tenants[0].id,
      kind: 'receipt',
      amount: 33_000,
      date: initial.referenceDate,
      reference: 'BANK-001',
      note: '',
    } satisfies Omit<DepositEntry, 'id'>;
    const received = dwellioReducer(initial, { type: 'RECORD_DEPOSIT', payload: receipt });
    const refunded = dwellioReducer(received, {
      type: 'RECORD_DEPOSIT',
      payload: { ...receipt, kind: 'refund', amount: 2_500 },
    });
    const deducted = dwellioReducer(refunded, {
      type: 'RECORD_DEPOSIT',
      payload: { ...receipt, kind: 'deduction', amount: 500, note: 'Repair' },
    });

    expect(summarizeDeposits(deducted.depositEntries)).toEqual({
      received: 33_000, refunded: 2_500, deducted: 500, held: 30_000,
    });
    expect(selectFinancialMetrics(deducted, 'all')).toEqual(selectFinancialMetrics(initial, 'all'));
    expect(dwellioReducer(deducted, {
      type: 'RECORD_DEPOSIT', payload: { ...receipt, kind: 'refund', amount: 30_000.01 },
    })).toBe(deducted);
  });

  it('loads older saved ledgers without treating required deposits as receipts', () => {
    const saved = createSeedState();
    const { depositEntries, ...legacyState } = saved;
    const restored = parseStoredState(JSON.stringify(legacyState));

    expect(restored.tenants).toEqual(saved.tenants);
    expect(restored.depositEntries).toEqual(depositEntries);
  });
});
