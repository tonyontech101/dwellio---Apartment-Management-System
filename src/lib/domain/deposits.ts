import type { DepositEntry, DwellioState } from './types';

export function summarizeDeposits(entries: DepositEntry[]) {
  let received = 0;
  let refunded = 0;
  let deducted = 0;
  for (const entry of entries) {
    const cents = Math.round(entry.amount * 100);
    if (entry.kind === 'receipt') received += cents;
    if (entry.kind === 'refund') refunded += cents;
    if (entry.kind === 'deduction') deducted += cents;
  }
  return {
    received: received / 100,
    refunded: refunded / 100,
    deducted: deducted / 100,
    held: (received - refunded - deducted) / 100,
  };
}

export function validateDeposit(state: DwellioState, entry: Omit<DepositEntry, 'id'>) {
  if (!state.tenants.some((tenant) => tenant.id === entry.tenantId)) return 'Choose a tenant.';
  if (!['receipt', 'refund', 'deduction'].includes(entry.kind)) return 'Choose a transaction type.';
  if (!Number.isFinite(entry.amount) || entry.amount <= 0 ||
      Number(entry.amount.toFixed(2)) !== entry.amount ||
      !Number.isSafeInteger(Math.round(entry.amount * 100))) {
    return 'Enter a positive amount with up to two decimal places.';
  }
  const date = new Date(entry.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== entry.date) {
    return 'Enter a valid transaction date.';
  }
  if (entry.kind === 'deduction' && !entry.note.trim()) return 'Enter a reason for the deduction.';

  if (entry.kind !== 'receipt') {
    const entries = state.depositEntries.filter((item) => item.tenantId === entry.tenantId);
    // Backdated withdrawals must leave enough funds on every affected date.
    const affectedDates = new Set([entry.date, ...entries.filter((item) => item.date > entry.date).map((item) => item.date)]);
    for (const day of affectedDates) {
      if (summarizeDeposits(entries.filter((item) => item.date <= day)).held < entry.amount) {
        return 'This amount exceeds the deposit available on that date or a later date.';
      }
    }
  }
  return null;
}
