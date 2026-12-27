import { describe, expect, it } from 'vitest';
import { createSeedState, CURRENT_BILLING_MONTH, REFERENCE_DATE } from './seed';
import {
  formatDueCountdown,
  formatMonthLabel,
  formatPercent,
  formatPHP,
  formatPHPCompact,
} from './format';

describe('formatters', () => {
  it('formats PHP currency with peso sign and thousand separators', () => {
    expect(formatPHP(0)).toBe('₱0');
    expect(formatPHP(22500)).toBe('₱22,500');
    expect(formatPHP(645000)).toBe('₱645,000');
  });

  it('formats compact PHP ticks for chart axes', () => {
    expect(formatPHPCompact(0)).toBe('₱0');
    expect(formatPHPCompact(250000)).toBe('₱250k');
    expect(formatPHPCompact(1200000)).toBe('₱1.2M');
  });

  it('formats percentages and billing month labels cleanly', () => {
    expect(formatPercent(88.888)).toBe('88.9%');
    expect(formatPercent(0)).toBe('0.0%');
    expect(formatMonthLabel('2026-12')).toBe('Dec 2026');
    expect(formatMonthLabel('2027-01')).toBe('Jan 2027');
  });

  it('formats due countdown relative to reference date', () => {
    expect(formatDueCountdown('2026-12-27', REFERENCE_DATE)).toBe('Due today');
    expect(formatDueCountdown('2026-12-30', REFERENCE_DATE)).toBe('Due in 3d');
    expect(formatDueCountdown('2026-12-20', REFERENCE_DATE)).toBe('7d overdue');
  });
});

describe('createSeedState', () => {
  it('seeds 3 buildings and 36 units with 32 occupied, 3 vacant, 1 maintenance', () => {
    const state = createSeedState();
    expect(state.properties).toHaveLength(3);
    expect(state.units).toHaveLength(36);
    expect(state.units.filter((u) => u.status === 'occupied')).toHaveLength(32);
    expect(state.units.filter((u) => u.status === 'vacant')).toHaveLength(3);
    expect(state.units.filter((u) => u.status === 'maintenance')).toHaveLength(1);
    expect(state.tenants).toHaveLength(32);
  });

  it('reconciles every invoice amountPaid 1:1 with linked transactions', () => {
    const state = createSeedState();
    const txByInvoice = new Map<string, number>();
    for (const tx of state.transactions) {
      txByInvoice.set(tx.invoiceId, (txByInvoice.get(tx.invoiceId) ?? 0) + tx.amount);
    }
    for (const inv of state.invoices) {
      expect(txByInvoice.get(inv.id) ?? 0).toBe(inv.amountPaid);
    }
  });

  it('seeds exact monthly collected totals from Jan (₱580k) down to Dec (₱180k)', () => {
    const state = createSeedState();
    const expectedCollected = [
      580_000,
      500_000,
      470_000,
      440_000,
      400_000,
      380_000,
      365_000,
      350_000,
      300_000,
      260_000,
      220_000,
      180_000,
    ];

    const actualCollected = expectedCollected.map((_, index) => {
      const billingMonth = `2026-${String(index + 1).padStart(2, '0')}`;
      return state.invoices
        .filter((inv) => inv.billingMonth === billingMonth)
        .reduce((sum, inv) => sum + inv.amountPaid, 0);
    });

    expect(actualCollected).toEqual(expectedCollected);
  });

  it('includes 4 overdue and 3 pending invoices in December 2026 plus 5 January 2027 upcoming bills', () => {
    const state = createSeedState();
    const dec = state.invoices.filter((i) => i.billingMonth === CURRENT_BILLING_MONTH);
    expect(dec).toHaveLength(32);
    const overdue = dec.filter((i) => i.amountPaid < i.amountDue && i.dueDate < REFERENCE_DATE);
    const pending = dec.filter((i) => i.amountPaid < i.amountDue && i.dueDate >= REFERENCE_DATE);
    const janUpcoming = state.invoices.filter((i) => i.billingMonth === '2027-01');
    expect(overdue).toHaveLength(4);
    expect(pending).toHaveLength(3);
    expect(janUpcoming).toHaveLength(5);
    expect(overdue.some((i) => i.amountPaid > 0)).toBe(true);
  });

  it('seeds 8 tenant concerns across open (incl. 1 anonymous), in_progress, and resolved states', () => {
    const state = createSeedState();
    expect(state.concerns).toHaveLength(8);
    expect(state.concerns.filter((c) => c.status === 'open')).toHaveLength(4);
    expect(state.concerns.filter((c) => c.isAnonymous)).toHaveLength(1);
    expect(state.concerns.filter((c) => c.status === 'in_progress')).toHaveLength(2);
    expect(state.concerns.filter((c) => c.status === 'resolved')).toHaveLength(2);
    expect(state.paymentSubmissions).toHaveLength(2);
    expect(state.saasClients).toHaveLength(6);
  });
});
