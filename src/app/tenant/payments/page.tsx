'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import {
  formatDueCountdown,
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
  formatTimeStamp,
} from '@/lib/domain/format';
import { getInvoiceLineItems, getInvoiceNumber } from '@/lib/domain/invoices';
import type { PaymentMethod, PaymentSubmissionStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const ONLINE_CHANNELS: PaymentMethod[] = [
  'GCash',
  'Maya',
  'BDO Transfer',
  'BPI Transfer',
];

const SUBMISSION_STATUS_META: Record<
  PaymentSubmissionStatus,
  { label: string; tone: BadgeTone }
> = {
  pending_verification: { label: 'Pending verification', tone: 'orange' },
  verified: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export default function TenantPaymentsPage() {
  const {
    state,
    tenantMetrics,
    activeTenantId,
    submitTenantPayment,
    openSheet,
  } = useDwellio();

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [amountInput, setAmountInput] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethod>('GCash');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [amountError, setAmountError] = useState<string>('');
  const [refError, setRefError] = useState<string>('');
  const [confirmationRef, setConfirmationRef] = useState<string | null>(null);

  const unpaidInvoices = tenantMetrics?.unpaidInvoices ?? [];

  // Reset form defaults when resident switches or unpaid invoice list changes
  useEffect(() => {
    setConfirmationRef(null);
    setReferenceNo('');
    setNote('');
    setAmountError('');
    setRefError('');
    setMethod('GCash');
    if (unpaidInvoices.length > 0) {
      setSelectedInvoiceId(unpaidInvoices[0].invoice.id);
      setAmountInput(String(unpaidInvoices[0].remaining));
    } else {
      setSelectedInvoiceId('');
      setAmountInput('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTenantId]);

  // Keep selected invoice valid if current one gets settled/updated
  useEffect(() => {
    if (unpaidInvoices.length === 0) {
      setSelectedInvoiceId('');
      setAmountInput('');
      return;
    }
    const existing = unpaidInvoices.find((i) => i.invoice.id === selectedInvoiceId);
    if (!existing) {
      setSelectedInvoiceId(unpaidInvoices[0].invoice.id);
      setAmountInput(String(unpaidInvoices[0].remaining));
    }
  }, [unpaidInvoices, selectedInvoiceId]);

  const selectedInvoice = useMemo(
    () => unpaidInvoices.find((i) => i.invoice.id === selectedInvoiceId) ?? null,
    [unpaidInvoices, selectedInvoiceId]
  );

  if (!tenantMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="Select an active resident account to view rent bills and receipts." />
      </Card>
    );
  }

  const currentYear = state.referenceDate.slice(0, 4);

  const handleInvoiceChange = (nextId: string) => {
    setSelectedInvoiceId(nextId);
    const match = unpaidInvoices.find((i) => i.invoice.id === nextId);
    if (match) {
      setAmountInput(String(match.remaining));
    }
    setAmountError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    let hasError = false;
    const parsedAmount = Number(amountInput.replace(/,/g, '').trim());
    const cleanAmount = Math.round(parsedAmount);
    const cleanRef = referenceNo.trim();

    if (!Number.isFinite(parsedAmount) || cleanAmount <= 0) {
      setAmountError('Enter a valid peso amount greater than ₱0.');
      hasError = true;
    } else if (cleanAmount > selectedInvoice.remaining) {
      setAmountError(
        `Amount cannot exceed the remaining balance of ${formatPHP(
          selectedInvoice.remaining
        )}.`
      );
      hasError = true;
    } else {
      setAmountError('');
    }

    if (!cleanRef) {
      setRefError(
        'Enter the transfer reference number from your e-wallet or bank receipt.'
      );
      hasError = true;
    } else {
      setRefError('');
    }

    if (hasError) return;

    submitTenantPayment({
      invoiceId: selectedInvoice.invoice.id,
      amount: cleanAmount,
      method,
      referenceNo: cleanRef,
      note: note.trim() || undefined,
    });

    setConfirmationRef(cleanRef);
    setReferenceNo('');
    setNote('');
    setAmountInput(String(selectedInvoice.remaining));
  };

  return (
    <div className="space-y-5">
      {/* Section A: Pay Rent Online */}
      <Card className="scroll-mt-20">
        <div id="pay-rent-form">
          <CardHeader
            title="Pay rent online"
            subtitle={`Unit ${tenantMetrics.unit.code} · ${tenantMetrics.property.name} · Submit your transfer reference for verification`}
          />
        </div>

        <div className="border-t border-[var(--border-row)] px-5 py-4 space-y-4">
          {confirmationRef && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-3 text-[13px] font-medium text-[var(--status-green-text)]"
            >
              <span className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span className="num">
                  Payment submitted for verification — Staff or Owner will review
                  reference {confirmationRef}.
                </span>
              </span>
              <button
                type="button"
                onClick={() => setConfirmationRef(null)}
                className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {unpaidInvoices.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-green-text)]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-[14px] font-medium text-[var(--text-primary)]">
                    All your current and upcoming rent bills are paid.
                  </div>
                  <p className="num mt-0.5 text-[13px] text-[var(--text-secondary)]">
                    Total rent settled in {currentYear}:{' '}
                    {formatPHP(tenantMetrics.totalPaidThisYear)}.
                  </p>
                </div>
              </div>
              <StatusBadge label="Settled" tone="green" dot />
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Bill Selector */}
                <div>
                  <label
                    htmlFor="tenant-pay-invoice"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Select rent bill
                  </label>
                  <select
                    id="tenant-pay-invoice"
                    value={selectedInvoiceId}
                    onChange={(e) => handleInvoiceChange(e.target.value)}
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] cursor-pointer"
                  >
                    {unpaidInvoices.map((item) => (
                      <option key={item.invoice.id} value={item.invoice.id}>
                        {formatMonthLabel(item.invoice.billingMonth)} Rent · Due{' '}
                        {formatShortDate(item.invoice.dueDate)} ·{' '}
                        {formatPHP(item.remaining)} remaining
                      </option>
                    ))}
                  </select>
                </div>

                {/* Amount Input */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="tenant-pay-amount"
                      className="block text-[13px] font-medium text-[var(--text-primary)]"
                    >
                      Payment amount (₱)
                    </label>
                    {selectedInvoice && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setAmountInput(
                              String(Math.round(selectedInvoice.remaining / 2))
                            );
                            setAmountError('');
                          }}
                          className="rounded-[6px] bg-[var(--bg-surface-secondary)] px-2 py-0.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          50%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAmountInput(String(selectedInvoice.remaining));
                            setAmountError('');
                          }}
                          className="rounded-[6px] bg-[var(--tint-blue-soft)] px-2 py-0.5 text-[13px] font-medium text-[var(--tint-blue-text)] transition-colors cursor-pointer"
                        >
                          Full balance
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    id="tenant-pay-amount"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={selectedInvoice?.remaining}
                    step={1}
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setAmountError('');
                    }}
                    aria-invalid={Boolean(amountError)}
                    aria-describedby={
                      amountError ? 'tenant-pay-amount-error' : undefined
                    }
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
                  />
                  {amountError && (
                    <p
                      id="tenant-pay-amount-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {amountError}
                    </p>
                  )}
                </div>
              </div>

              {/* Selected Bill Summary */}
              {selectedInvoice && (() => {
                const selectedItems = getInvoiceLineItems(selectedInvoice.invoice);
                const invNo = getInvoiceNumber(
                  selectedInvoice.invoice,
                  tenantMetrics.unit.code
                );
                return (
                  <div className="space-y-2.5 rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-4 py-3 text-[13px]">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div>
                        <span className="text-[var(--text-secondary)]">Statement: </span>
                        <span className="num font-medium text-[var(--text-primary)]">
                          {formatMonthLabel(selectedInvoice.invoice.billingMonth)} · {invNo}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">Due date: </span>
                        <span className="num font-medium text-[var(--text-primary)]">
                          {formatFullDate(selectedInvoice.invoice.dueDate)} (
                          {formatDueCountdown(
                            selectedInvoice.invoice.dueDate,
                            state.referenceDate
                          )}
                          )
                        </span>
                      </div>
                      <div className="sm:text-right">
                        <span className="text-[var(--text-secondary)]">Remaining: </span>
                        <span className="num font-semibold text-[var(--text-primary)]">
                          {formatPHP(selectedInvoice.remaining)}
                        </span>
                      </div>
                    </div>

                    {selectedItems.length > 1 && (
                      <div className="border-t border-[var(--border-row)] pt-2.5">
                        <div className="mb-1.5 text-[13px] font-medium text-[var(--text-secondary)]">
                          Itemized charges ({selectedItems.length})
                        </div>
                        <ul className="space-y-1">
                          {selectedItems.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-2 text-[13px]"
                            >
                              <span className="text-[var(--text-primary)]">
                                {item.label}
                                {item.detail ? (
                                  <span className="num text-[var(--text-secondary)]">
                                    {' '}
                                    · {item.detail}
                                  </span>
                                ) : null}
                              </span>
                              <span
                                className={`num font-medium ${
                                  item.amount < 0
                                    ? 'text-[var(--status-green-text)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.amount < 0
                                  ? `-${formatPHP(Math.abs(item.amount))}`
                                  : formatPHP(item.amount)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Online Payment Channel */}
              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
                  Online payment channel
                </span>
                <div
                  role="group"
                  aria-label="Online payment channel"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {ONLINE_CHANNELS.map((channel) => {
                    const active = method === channel;
                    return (
                      <button
                        key={channel}
                        type="button"
                        onClick={() => setMethod(channel)}
                        aria-pressed={active}
                        className={`h-10 rounded-[8px] border px-3 text-[13px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--tint-blue)] bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]'
                            : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {channel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Transfer Reference Number (Required) */}
                <div>
                  <label
                    htmlFor="tenant-pay-ref"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Transfer reference number
                  </label>
                  <input
                    id="tenant-pay-ref"
                    type="text"
                    required
                    placeholder="e.g., GC-90418273 or BPI-44109283"
                    value={referenceNo}
                    onChange={(e) => {
                      setReferenceNo(e.target.value);
                      setRefError('');
                    }}
                    aria-invalid={Boolean(refError)}
                    aria-describedby={refError ? 'tenant-pay-ref-error' : 'tenant-pay-ref-hint'}
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                  />
                  {refError ? (
                    <p
                      id="tenant-pay-ref-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {refError}
                    </p>
                  ) : (
                    <p
                      id="tenant-pay-ref-hint"
                      className="mt-1.5 text-[13px] text-[var(--text-secondary)]"
                    >
                      Required so billing staff can match your online transfer.
                    </p>
                  )}
                </div>

                {/* Optional Note */}
                <div>
                  <label
                    htmlFor="tenant-pay-note"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Note (optional)
                  </label>
                  <input
                    id="tenant-pay-note"
                    type="text"
                    placeholder="e.g., Paid December balance via mobile transfer"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Submitted transfers stay pending until verified by Property Staff or Owner.
                </p>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Submit Payment
                </button>
              </div>
            </form>
          )}
        </div>
      </Card>

      {/* Section B: Payment Submissions Status Tracker */}
      <Card>
        <CardHeader
          title="Payment submissions status tracker"
          subtitle={`${tenantMetrics.submissions.length} ${
            tenantMetrics.submissions.length === 1 ? 'submission' : 'submissions'
          } · ${tenantMetrics.pendingSubmissions.length} pending verification`}
        />

        <div className="border-t border-[var(--border-row)] px-5 py-3">
          {tenantMetrics.submissions.length === 0 ? (
            <EmptyState message="No online payment submissions yet. Transfers you submit above appear here with live verification updates." />
          ) : (
            <ul className="divide-y divide-[var(--border-row)]">
              {tenantMetrics.submissions.map((item) => {
                const meta = SUBMISSION_STATUS_META[item.submission.status];
                return (
                  <li key={item.submission.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num text-[14px] font-medium text-[var(--text-primary)]">
                            {item.invoice
                              ? `${formatMonthLabel(item.invoice.billingMonth)} Rent`
                              : 'Rent payment'}
                          </span>
                          <StatusBadge label={item.submission.method} tone="neutral" />
                          <StatusBadge label={meta.label} tone={meta.tone} dot />
                        </div>
                        <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                          Ref {item.submission.referenceNo} · Submitted{' '}
                          {formatFullDate(item.submission.submittedAt)} at{' '}
                          {formatTimeStamp(item.submission.submittedAt)}
                        </div>
                        {item.submission.note && (
                          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                            Note: {item.submission.note}
                          </p>
                        )}
                      </div>

                      <div className="num text-[16px] font-semibold text-[var(--text-primary)] shrink-0">
                        {formatPHP(item.submission.amount)}
                      </div>
                    </div>

                    {item.submission.status === 'rejected' &&
                      item.submission.reviewNote && (
                        <div className="rounded-[8px] border border-[var(--border-separator)] bg-[var(--status-red-bg)] px-3.5 py-2.5 text-[13px] text-[var(--status-red-text)]">
                          <span className="font-medium">
                            Reviewer note
                            {item.submission.reviewedBy
                              ? ` (${item.submission.reviewedBy})`
                              : ''}
                            :{' '}
                          </span>
                          <span>{item.submission.reviewNote}</span>
                        </div>
                      )}

                    {item.submission.status === 'verified' &&
                      item.submission.reviewedBy && (
                        <div className="num rounded-[8px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-3.5 py-2 text-[13px] text-[var(--status-green-text)]">
                          Verified by {item.submission.reviewedBy}
                          {item.submission.reviewedAt
                            ? ` on ${formatFullDate(item.submission.reviewedAt)}`
                            : ''}
                          {item.submission.reviewNote
                            ? ` · ${item.submission.reviewNote}`
                            : ''}
                        </div>
                      )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      {/* Section C: Settled Receipts History */}
      <Card>
        <CardHeader
          title="Settled receipts history"
          subtitle={`${tenantMetrics.transactions.length} settled ${
            tenantMetrics.transactions.length === 1 ? 'receipt' : 'receipts'
          } · ${formatPHP(tenantMetrics.totalPaidThisYear)} paid in ${currentYear}`}
        />

        <div className="overflow-x-auto border-t border-[var(--border-row)]">
          {tenantMetrics.transactions.length === 0 ? (
            <div className="p-5">
              <EmptyState message="No settled rent receipts recorded for your lease yet." />
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                  <th scope="col" className="py-2.5 pl-5 pr-3">
                    Date
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Billing Month
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Channel
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Reference
                  </th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)]">
                {tenantMetrics.transactions.map((item) => (
                  <tr
                    key={item.transaction.id}
                    tabIndex={0}
                    onClick={() =>
                      openSheet({
                        type: 'transaction-receipt',
                        transactionId: item.transaction.id,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openSheet({
                          type: 'transaction-receipt',
                          transactionId: item.transaction.id,
                        });
                      }
                    }}
                    className="hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors"
                  >
                    <td className="num py-3 pl-5 pr-3 text-[var(--text-primary)] whitespace-nowrap">
                      {formatFullDate(item.transaction.paidAt)}
                    </td>
                    <td className="num py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                      {item.invoice
                        ? formatMonthLabel(item.invoice.billingMonth)
                        : 'Rent payment'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusBadge label={item.transaction.method} tone="neutral" />
                    </td>
                    <td className="num py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                      {item.transaction.referenceNo}
                    </td>
                    <td className="num py-3 pl-3 pr-5 text-right font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {formatPHP(item.transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
