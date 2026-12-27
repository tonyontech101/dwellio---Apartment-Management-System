'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  formatDueCountdown,
  formatFullDate,
  formatMonthLabel,
  formatPHP,
} from '@/lib/domain/format';
import type { PaymentMethod } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { SlideOverSheet } from '@/components/ui/sheet';

const METHODS: PaymentMethod[] = [
  'GCash',
  'Maya',
  'BDO Transfer',
  'BPI Transfer',
  'Cash',
];

interface RecordPaymentSheetProps {
  open: boolean;
  initialInvoiceId?: string;
  onClose: () => void;
}

export function RecordPaymentSheet({
  open,
  initialInvoiceId,
  onClose,
}: RecordPaymentSheetProps) {
  const { state, metrics, recordPayment } = useDwellio();

  const selectableInvoices = metrics.unpaidInvoices;
  const [selectedId, setSelectedId] = useState<string>('');
  const [amountInput, setAmountInput] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethod>('GCash');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string>('');

  const selected = useMemo(
    () => selectableInvoices.find((i) => i.invoice.id === selectedId) ?? null,
    [selectableInvoices, selectedId]
  );

  useEffect(() => {
    if (!open) return;
    const match =
      (initialInvoiceId &&
        selectableInvoices.find((i) => i.invoice.id === initialInvoiceId)) ||
      selectableInvoices[0];

    if (match) {
      setSelectedId(match.invoice.id);
      setAmountInput(String(match.remaining));
    } else {
      setSelectedId('');
      setAmountInput('');
    }
    setMethod('GCash');
    setReferenceNo('');
    setNote('');
    setError('');
  }, [open, initialInvoiceId, selectableInvoices]);

  const handleInvoiceChange = (nextId: string) => {
    setSelectedId(nextId);
    const inv = selectableInvoices.find((i) => i.invoice.id === nextId);
    if (inv) setAmountInput(String(inv.remaining));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const parsed = Number(amountInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter a valid peso amount greater than ₱0.');
      return;
    }
    if (Math.round(parsed) > selected.remaining) {
      setError(
        `Amount cannot exceed the remaining balance of ${formatPHP(selected.remaining)}.`
      );
      return;
    }

    recordPayment({
      invoiceId: selected.invoice.id,
      amount: Math.round(parsed),
      method,
      referenceNo: referenceNo.trim() || undefined,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title="Record Payment"
      subtitle="Settle a full or partial rent invoice and update totals live."
      footer={
        selected ? (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="record-payment-form"
              className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
            >
              Save Payment
            </button>
          </div>
        ) : undefined
      }
    >
      {selectableInvoices.length === 0 ? (
        <EmptyState message="All invoices in the selected scope are already paid in full." />
      ) : (
        <form id="record-payment-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="payment-invoice"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Rent invoice
            </label>
            <select
              id="payment-invoice"
              value={selectedId}
              onChange={(e) => handleInvoiceChange(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              {selectableInvoices.map((item) => (
                <option key={item.invoice.id} value={item.invoice.id}>
                  {item.property.shortName} {item.unit.code} — {item.tenant.fullName} (
                  {formatMonthLabel(item.invoice.billingMonth)} ·{' '}
                  {formatPHP(item.remaining)})
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3.5 space-y-1.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Billing cycle</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {formatMonthLabel(selected.invoice.billingMonth)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Due date</span>
                <span className="num font-medium text-[var(--text-primary)]">
                  {formatFullDate(selected.invoice.dueDate)} (
                  {formatDueCountdown(selected.invoice.dueDate, state.referenceDate)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Total due / paid</span>
                <span className="num text-[var(--text-primary)]">
                  {formatPHP(selected.invoice.amountDue)} /{' '}
                  {formatPHP(selected.invoice.amountPaid)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-separator)] pt-1.5">
                <span className="font-medium text-[var(--text-primary)]">
                  Remaining balance
                </span>
                <span className="num text-[14px] font-semibold text-[var(--text-primary)]">
                  {formatPHP(selected.remaining)}
                </span>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="payment-amount"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Amount received (₱)
              </label>
              {selected && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAmountInput(String(Math.round(selected.remaining / 2)));
                      setError('');
                    }}
                    className="rounded-[6px] bg-[var(--bg-surface-secondary)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAmountInput(String(selected.remaining));
                      setError('');
                    }}
                    className="rounded-[6px] bg-[var(--tint-blue-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--tint-blue-text)] cursor-pointer"
                  >
                    Full balance
                  </button>
                </div>
              )}
            </div>
            <input
              id="payment-amount"
              type="number"
              inputMode="numeric"
              min={1}
              max={selected?.remaining}
              step={1}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setError('');
              }}
              aria-describedby={error ? 'payment-amount-error' : undefined}
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
            />
            {error && (
              <p
                id="payment-amount-error"
                className="mt-1.5 text-[12px] font-medium text-[var(--status-red-text)]"
              >
                {error}
              </p>
            )}
          </div>

          <div>
            <span className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5">
              Payment channel
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {METHODS.map((m) => {
                const active = method === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    aria-pressed={active}
                    className={`h-9 rounded-[8px] border px-2 text-[12px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--tint-blue)] bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]'
                        : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="payment-ref"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Reference number (optional)
            </label>
            <input
              id="payment-ref"
              type="text"
              placeholder="Auto-generated if left blank"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="payment-note"
              className="block text-[13px] font-medium text-[var(--text-primary)] mb-1.5"
            >
              Owner note (optional)
            </label>
            <textarea
              id="payment-note"
              rows={2}
              placeholder="e.g., Received via GCash screenshot verification"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        </form>
      )}
    </SlideOverSheet>
  );
}
